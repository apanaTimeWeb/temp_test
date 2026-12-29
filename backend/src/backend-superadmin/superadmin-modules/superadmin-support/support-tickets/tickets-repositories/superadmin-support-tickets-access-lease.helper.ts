// RESPONSIBILITY: Fail-closed PostgreSQL repository for audited time-limited support_access_grants leases on live support tickets.
// FLOW: SuperadminSupportTicketsService -> SuperadminSupportTicketsAccessLeaseRepository -> PostgreSQL (support_access_grants, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import {
  SuperadminSupportTicketsInternalException,
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import {
  mapSupportTicketsPgError,
  normalizeAuditMeta,
  resolveAuditableActorId,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-pg.helpers.js';
import { UUID_REGEX } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import type { SupportTicketsAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export interface SupportAccessLeaseRecord {
  grantId: string; ticketId: string; libraryId: string; granteeUserId: string; grantorUserId: string;
  grantedTo: string; grantedBy: string;
  scopeKey: 'support.diagnostics:read' | 'support.troubleshooting:write';
  scope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation';
  justification: string; grantedAt: string; expiresAt: string; revokedAt: string | null;
  auditId: string; hasActiveAccess: boolean; durationMinutes: number; persistedInDb: true;
}

const SCOPE_TO_KEY = {
  'Read-Only Diagnostics': 'support.diagnostics:read',
  'Full Troubleshooting Mutation': 'support.troubleshooting:write',
} as const;
const KEY_TO_SCOPE = {
  'support.diagnostics:read': 'Read-Only Diagnostics',
  'support.troubleshooting:write': 'Full Troubleshooting Mutation',
} as const;

function mapLeaseRow(row: Record<string, unknown>): SupportAccessLeaseRecord {
  const grantedAt = row.granted_at instanceof Date ? row.granted_at : new Date(String(row.granted_at));
  const expiresAt = row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at));
  const revokedAt = row.revoked_at ? (row.revoked_at instanceof Date ? row.revoked_at : new Date(String(row.revoked_at))) : null;
  const scopeKey = row.scope_key === 'support.troubleshooting:write' ? 'support.troubleshooting:write' : 'support.diagnostics:read';
  return {
    grantId: String(row.id), ticketId: String(row.ticket_id), libraryId: String(row.library_id),
    granteeUserId: String(row.grantee_user_id), grantorUserId: String(row.grantor_user_id),
    grantedTo: String(row.grantee_name ?? row.grantee_user_id), grantedBy: String(row.grantor_name ?? row.grantor_user_id),
    scopeKey, scope: KEY_TO_SCOPE[scopeKey], justification: String(row.justification ?? ''),
    grantedAt: grantedAt.toISOString(), expiresAt: expiresAt.toISOString(), revokedAt: revokedAt ? revokedAt.toISOString() : null,
    auditId: String(row.audit_log_id), hasActiveAccess: revokedAt === null && expiresAt.getTime() > Date.now(),
    durationMinutes: Math.max(1, Math.round((expiresAt.getTime() - grantedAt.getTime()) / 60_000)), persistedInDb: true,
  };
}

@Injectable()
export class SuperadminSupportTicketsAccessLeaseRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDb(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.DATASOURCE_UNAVAILABLE');
  }

  async getLatestLeaseAsync(ticketId: string): Promise<SupportAccessLeaseRecord | null> {
    if (!UUID_REGEX.test(ticketId)) return null;
    try {
      const rows = (await this.assertDb().query(
        `SELECT g.*, COALESCE(NULLIF(BTRIM(ge.display_name), ''), ge.email) AS grantee_name,
                COALESCE(NULLIF(BTRIM(gr.display_name), ''), gr.email) AS grantor_name
           FROM public.support_access_grants g
           LEFT JOIN public.users ge ON ge.id = g.grantee_user_id
           LEFT JOIN public.users gr ON gr.id = g.grantor_user_id
          WHERE g.ticket_id = $1::uuid ORDER BY g.granted_at DESC, g.id DESC LIMIT 1`,
        [ticketId],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? mapLeaseRow(rows[0]) : null;
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED');
    }
  }

  async grantLeaseAsync(
    params: {
      ticketId: string; granteeUserId: string; durationMinutes: number;
      scope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation'; justification: string;
    },
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<SupportAccessLeaseRecord> {
    if (!UUID_REGEX.test(params.ticketId)) {
      throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.LEASE_INVALID_TICKET', 'Ticket ID must be a valid UUID.');
    }
    if (!UUID_REGEX.test(params.granteeUserId)) {
      throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.LEASE_INVALID_GRANTEE', 'Grantee support agent UUID is required.');
    }
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (tx) => {
        const grantorId = await resolveAuditableActorId(tx, auditMeta.actorId);
        if (!grantorId) {
          throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.LEASE_ACTOR_REQUIRED', 'Authenticated user UUID is required to grant a lease.');
        }
        if (grantorId.toLowerCase() === params.granteeUserId.toLowerCase()) {
          throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.DUAL_CONTROL_REQUIRED', 'Dual-control rule: grantee agent must be different from the granting superadmin.');
        }
        const ticketRows = (await tx.query(`SELECT id, library_id FROM public.superadmin_support_tickets_records WHERE id = $1 AND deleted_at IS NULL LIMIT 1`, [params.ticketId])) as Array<{ id: string; library_id: string }>;
        const ticket = ticketRows[0];
        if (!ticket) throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.NOT_FOUND', `Support ticket ${params.ticketId} not found.`);
        if (!UUID_REGEX.test(ticket.library_id)) throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.LEASE_LIBRARY_INVALID', 'Ticket must be linked to a valid library UUID.');
        const granteeRows = (await tx.query(`SELECT id, COALESCE(NULLIF(BTRIM(display_name), ''), email) AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [params.granteeUserId])) as Array<{ id: string; name: string }>;
        if (!granteeRows[0]) throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.GRANTEE_NOT_FOUND', 'Grantee support agent was not found.');
        const grantorRows = (await tx.query(`SELECT COALESCE(NULLIF(BTRIM(display_name), ''), email) AS name FROM public.users WHERE id = $1::uuid LIMIT 1`, [grantorId])) as Array<{ name: string }>;

        await tx.query(`UPDATE public.support_access_grants SET revoked_at = NOW(), updated_at = NOW() WHERE ticket_id = $1::uuid AND revoked_at IS NULL`, [params.ticketId]);
        const grantId = randomUUID();
        const auditLogId = randomUUID();
        const grantedAt = new Date();
        const expiresAt = new Date(grantedAt.getTime() + params.durationMinutes * 60_000);
        const scopeKey = SCOPE_TO_KEY[params.scope];
        const meta = normalizeAuditMeta(auditMeta);

        const existingLib = (await tx.query(`SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`, [ticket.library_id])) as Array<{ id?: string }>;
        const safeAuditLibraryId = Array.isArray(existingLib) && existingLib.length > 0 ? ticket.library_id : null;
        await tx.query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id, ip_address)
           VALUES ($1::uuid,$2::uuid,$3,'SUPPORT_ACCESS_GRANTED',CURRENT_TIMESTAMP,'SUCCESS','SUPPORT_ACCESS_GRANT',$4::text,$5::uuid,$6::jsonb,$7::uuid,$8::inet)`,
          [auditLogId, grantorId, meta.actorRole, grantId, meta.requestId, JSON.stringify({ grantId, ticketId: params.ticketId, libraryId: ticket.library_id, granteeUserId: params.granteeUserId, scopeKey, durationMinutes: params.durationMinutes, expiresAt: expiresAt.toISOString() }), safeAuditLibraryId, meta.ipAddress],
        );
        await tx.query(
          `INSERT INTO public.support_access_grants (id, created_at, updated_at, ticket_id, library_id, grantee_user_id, grantor_user_id, scope_key, justification, granted_at, expires_at, revoked_at, audit_log_id)
           VALUES ($1::uuid,$2::timestamptz,$2::timestamptz,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7,$8,$2::timestamptz,$9::timestamptz,NULL,$10::uuid)`,
          [grantId, grantedAt.toISOString(), params.ticketId, ticket.library_id, params.granteeUserId, grantorId, scopeKey, params.justification.trim(), expiresAt.toISOString(), auditLogId],
        );
        await tx.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid,$2::uuid,'SUPPORT.ACCESS_LEASE.GRANTED',$3::uuid,$4::jsonb,1,CURRENT_TIMESTAMP,0,'PENDING')`,
          [randomUUID(), randomUUID(), grantId, JSON.stringify({ grantId, ticketId: params.ticketId, libraryId: ticket.library_id, granteeUserId: params.granteeUserId, scopeKey, expiresAt: expiresAt.toISOString() })],
        );
        const lease: SupportAccessLeaseRecord = {
          grantId, ticketId: params.ticketId, libraryId: ticket.library_id, granteeUserId: params.granteeUserId, grantorUserId: grantorId,
          grantedTo: granteeRows[0].name, grantedBy: grantorRows[0]?.name ?? grantorId, scopeKey, scope: params.scope, justification: params.justification.trim(),
          grantedAt: grantedAt.toISOString(), expiresAt: expiresAt.toISOString(), revokedAt: null, auditId: auditLogId, hasActiveAccess: true, durationMinutes: params.durationMinutes, persistedInDb: true,
        };
        await tx.query(`UPDATE public.superadmin_support_tickets_records SET time_limited_access = $2::jsonb, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`, [params.ticketId, JSON.stringify(lease)]);
        return lease;
      });
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.PERSIST_FAILED');
    }
  }

  async revokeLeaseAsync(ticketId: string, auditMeta: SupportTicketsAuditMeta): Promise<{ revokedCount: number; ticketId: string }> {
    if (!UUID_REGEX.test(ticketId)) {
      throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.LEASE_INVALID_TICKET', 'Ticket ID must be a valid UUID.');
    }
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (tx) => {
        const ticketCheck = (await tx.query(`SELECT id FROM public.superadmin_support_tickets_records WHERE id = $1 AND deleted_at IS NULL LIMIT 1`, [ticketId])) as Array<{ id: string }>;
        if (!ticketCheck[0]) throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.NOT_FOUND', `Support ticket ${ticketId} not found.`);
        const updated = (await tx.query(`UPDATE public.support_access_grants SET revoked_at = NOW(), updated_at = NOW() WHERE ticket_id = $1::uuid AND revoked_at IS NULL RETURNING id`, [ticketId])) as Array<{ id: string }>;
        await tx.query(`UPDATE public.superadmin_support_tickets_records SET time_limited_access = $2::jsonb, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`, [ticketId, JSON.stringify({ hasActiveAccess: false, persistedInDb: true })]);
        const actorId = await resolveAuditableActorId(tx, auditMeta.actorId);
        const meta = normalizeAuditMeta(auditMeta);
        await tx.query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
           VALUES ($1::uuid,$2::uuid,$3,'SUPPORT_ACCESS_REVOKED',CURRENT_TIMESTAMP,'SUCCESS','SUPPORT_ACCESS_GRANT',$4::text,$5::uuid,$6::jsonb,$7::inet)`,
          [randomUUID(), actorId, meta.actorRole, ticketId, meta.requestId, JSON.stringify({ ticketId, revokedCount: updated.length }), meta.ipAddress],
        );
        await tx.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid,$2::uuid,'SUPPORT.ACCESS_LEASE.REVOKED',$3::uuid,$4::jsonb,1,CURRENT_TIMESTAMP,0,'PENDING')`,
          [randomUUID(), randomUUID(), ticketId, JSON.stringify({ ticketId, revokedCount: updated.length })],
        );
        return { revokedCount: updated.length, ticketId };
      });
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.PERSIST_FAILED');
    }
  }
}
