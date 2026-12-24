// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for support-tickets (dynamic SLA, two-way tenant sync, module-local lookups, atomic audit & outbox).
// FLOW: Services -> SuperadminSupportTicketsSearchRepository -> helpers -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SUPPORT_TICKETS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import {
  SuperadminSupportTicketsConflictException,
  SuperadminSupportTicketsInternalException,
  SuperadminSupportTicketsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { readSupportTicketAttachmentFromDb } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-attachment.helper.js';
import {
  querySupportAgents,
  querySupportLibraries,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-lookup.helpers.js';
import {
  mapSupportTicketsPgError,
  normalizeAuditMeta,
  resolveAuditableActorId,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-pg.helpers.js';
import {
  UUID_REGEX,
  buildTicketFilterClause,
  buildTicketWriteParams,
  mapTicketRow,
  type SupportTicketRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import {
  mirrorCreatedTicketToTenantTx,
  syncTransitionToTenantTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-tenant-sync.helpers.js';
import {
  SLA_BREACH_EXPR_SQL,
  computeSupportAvgFirstResponseMinutes,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.js';
import type {
  SupportTicketAgentOption,
  SupportTicketLibraryOption,
  SupportTicketRecord,
  SupportTicketsAuditMeta,
  SupportTicketsPageResult,
  SupportTicketsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

const DYNAMIC_SELECT_COLUMNS = `id, library_id, tenant_name, category, priority, subject, description, contact, phone, email, status, assigned_to, escalated_to, escalation, resolution_notes, resolution, internal_notes, attachments_list, time_limited_access, messages, replies, has_attachment, (${SLA_BREACH_EXPR_SQL}) AS sla_breach, created_at, updated_at`;

const INSERT_TICKET_SQL = `INSERT INTO public.superadmin_support_tickets_records (id, library_id, tenant_name, category, priority, subject, description, contact, phone, email, status, assigned_to, escalated_to, escalation, resolution_notes, resolution, internal_notes, attachments_list, time_limited_access, messages, replies, has_attachment, sla_breach, created_at, updated_at, deleted_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,$16::jsonb,$17::jsonb,$18::jsonb,$19::jsonb,$20::jsonb,$21,$22,$23,$24::timestamptz,NOW(),NULL) ON CONFLICT (id) DO NOTHING RETURNING id`;
const UPDATE_TICKET_SQL = `UPDATE public.superadmin_support_tickets_records SET library_id=$2, tenant_name=$3, category=$4, priority=$5, subject=$6, description=$7, contact=$8, phone=$9, email=$10, status=$11, assigned_to=$12, escalated_to=$13, escalation=$14::jsonb, resolution_notes=$15, resolution=$16::jsonb, internal_notes=$17::jsonb, attachments_list=$18::jsonb, time_limited_access=$19::jsonb, messages=$20::jsonb, replies=$21, has_attachment=$22, sla_breach=$23, updated_at=NOW() WHERE id=$1 AND deleted_at IS NULL RETURNING id`;
const SUMMARY_SQL = `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status IN ('Open', 'In-Progress', 'Escalated', 'Reopened'))::int AS open_count, COUNT(*) FILTER (WHERE ${SLA_BREACH_EXPR_SQL})::int AS sla_breach_count, COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS resolved_count FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL`;

@Injectable()
export class SuperadminSupportTicketsSearchRepository implements SupportTicketsRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.DATASOURCE_UNAVAILABLE');
  }

  async findPageAsync(query: {
    status?: string; priority?: string; category?: string; search?: string; page: number; limit: number;
  }): Promise<SupportTicketsPageResult> {
    const ds = this.assertReadableSource();
    const { whereClause, params } = buildTicketFilterClause(query);
    const offset = (query.page - 1) * query.limit;

    try {
      const [countRows, summaryRows, itemRows, responseRows] = (await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_support_tickets_records WHERE ${whereClause}`, params),
        ds.query(SUMMARY_SQL),
        ds.query(
          `SELECT ${DYNAMIC_SELECT_COLUMNS} FROM public.superadmin_support_tickets_records
           WHERE ${whereClause} ORDER BY updated_at DESC, id DESC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
          [...params, query.limit, offset],
        ),
        ds.query(
          `SELECT created_at, messages FROM public.superadmin_support_tickets_records
           WHERE deleted_at IS NULL AND messages IS NOT NULL`,
        ),
      ])) as [
        Array<{ total: number }>,
        Array<{ total: number; open_count: number; sla_breach_count: number; resolved_count: number }>,
        SupportTicketRow[],
        Array<{ created_at: Date | string; messages: unknown }>,
      ];

      const s = summaryRows[0];
      const totalAll = Number(s?.total ?? 0);
      const slaBreachCount = Number(s?.sla_breach_count ?? 0);
      return {
        items: itemRows.map((row) => mapTicketRow(row)),
        total: Number(countRows[0]?.total ?? 0),
        page: query.page,
        limit: query.limit,
        summary: {
          total: totalAll,
          openCount: Number(s?.open_count ?? 0),
          slaBreachCount,
          resolvedCount: Number(s?.resolved_count ?? 0),
          avgFirstResponseMinutes: computeSupportAvgFirstResponseMinutes(responseRows),
          slaCompliancePercent: totalAll > 0 ? Math.round(((totalAll - slaBreachCount) / totalAll) * 100) : null,
        },
      };
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED');
    }
  }

  async findByIdAsync(id: string): Promise<SupportTicketRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${DYNAMIC_SELECT_COLUMNS} FROM public.superadmin_support_tickets_records
         WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as SupportTicketRow[];
      return rows[0] ? mapTicketRow(rows[0]) : null;
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED');
    }
  }

  async saveAsync(
    record: SupportTicketRecord,
    operation: 'create' | 'transition',
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<SupportTicketRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        const writeParams = buildTicketWriteParams(record);
        const rows = (operation === 'create'
          ? await tx.query(INSERT_TICKET_SQL, writeParams)
          : await tx.query(UPDATE_TICKET_SQL, writeParams.slice(0, 23))) as Array<{ id?: string }>;
        if (rows.length === 0) {
          if (operation === 'create') {
            throw new SuperadminSupportTicketsConflictException('SUPPORT.TICKETS.CONFLICT', 'Support ticket ID already exists.');
          }
          throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.NOT_FOUND', `Support ticket ${record.id} not found.`);
        }

        if (operation === 'create') {
          await mirrorCreatedTicketToTenantTx(tx, record);
        } else {
          await syncTransitionToTenantTx(tx, record);
        }

        const auditableActorId = await resolveAuditableActorId(tx, auditMeta.actorId);
        const meta = normalizeAuditMeta(auditMeta);
        const actionName = operation === 'create' ? 'CREATE_TICKET' : 'TRANSITION_TICKET';
        const eventType = operation === 'create'
          ? SUPERADMIN_SUPPORT_TICKETS_EVENTS.TICKET_CREATED
          : SUPERADMIN_SUPPORT_TICKETS_EVENTS.TICKET_TRANSITIONED;

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES ($1::uuid,$2::uuid,$3,$4,CURRENT_TIMESTAMP,'SUCCESS','SUPPORT_TICKET',$5::text,$6::uuid,$7::jsonb,$8::inet)`,
          [
            randomUUID(), auditableActorId, meta.actorRole, actionName, record.id, meta.requestId,
            JSON.stringify({ ticketId: record.id, status: record.status, priority: record.priority, assignedTo: record.assignedTo, category: record.category }),
            meta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(record.id) ? record.id : auditableActorId ?? randomUUID();
        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           ) VALUES ($1::uuid,$2::uuid,$3::text,$4::uuid,$5::jsonb,1,CURRENT_TIMESTAMP,0,'PENDING')`,
          [
            randomUUID(), randomUUID(), eventType, outboxAggregateId,
            JSON.stringify({ ticketId: record.id, actorId: auditMeta.actorId, status: record.status, priority: record.priority }),
          ],
        );
      });
      return record;
    } catch (err) {
      mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.PERSIST_FAILED');
    }
  }

  async listLibrariesAsync(search?: string): Promise<SupportTicketLibraryOption[]> {
    try { return await querySupportLibraries(this.assertReadableSource(), search); } catch (err) { mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED'); }
  }

  async listAgentsAsync(): Promise<SupportTicketAgentOption[]> {
    try { return await querySupportAgents(this.assertReadableSource()); } catch (err) { mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED'); }
  }

  async getAttachmentAsync(ticketId: string) {
    try { return await readSupportTicketAttachmentFromDb(this.assertReadableSource(), ticketId); } catch (err) { mapSupportTicketsPgError(err, 'SUPPORT.TICKETS.QUERY_FAILED'); }
  }
}
