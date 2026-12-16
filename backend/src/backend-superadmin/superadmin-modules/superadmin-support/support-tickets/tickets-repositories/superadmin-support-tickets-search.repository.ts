// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for support-tickets (SQL filtering, pagination, transactional audit & outbox).
// FLOW: Services -> SuperadminSupportTicketsSearchRepository -> PostgreSQL (superadmin_support_tickets_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSupportTicketsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import type {
  SupportTicketRecord,
  SupportTicketsAuditMeta,
  SupportTicketsPageResult,
  SupportTicketsRepositoryPort,
  SupportTicketsSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const TICKET_SELECT_COLUMNS =
  'id, library_id, tenant_name, category, priority, subject, description, contact, phone, email, status, assigned_to, escalated_to, escalation, resolution_notes, resolution, internal_notes, attachments_list, time_limited_access, messages, replies, has_attachment, sla_breach, created_at, updated_at';

interface SupportTicketRow {
  readonly id: string;
  readonly library_id: string;
  readonly tenant_name: string;
  readonly category: string;
  readonly priority: SupportTicketRecord['priority'];
  readonly subject: string;
  readonly description: string | null;
  readonly contact: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly status: SupportTicketRecord['status'];
  readonly assigned_to: string;
  readonly escalated_to: string | null;
  readonly escalation: SupportTicketRecord['escalation'] | string | null;
  readonly resolution_notes: string | null;
  readonly resolution: SupportTicketRecord['resolution'] | string | null;
  readonly internal_notes: SupportTicketRecord['internalNotes'] | string | null;
  readonly attachments_list: SupportTicketRecord['attachmentsList'] | string | null;
  readonly time_limited_access: SupportTicketRecord['timeLimitedAccess'] | string | null;
  readonly messages: SupportTicketRecord['messages'] | string | null;
  readonly replies: number;
  readonly has_attachment: boolean;
  readonly sla_breach: boolean;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

function parseTicketJson<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  return typeof value === 'string' ? (JSON.parse(value) as T) : value;
}

function mapTicketRow(row: SupportTicketRow): SupportTicketRecord {
  const escalation = parseTicketJson(row.escalation);
  const resolution = parseTicketJson(row.resolution);
  const internalNotes = parseTicketJson(row.internal_notes);
  const attachmentsList = parseTicketJson(row.attachments_list);
  const timeLimitedAccess = parseTicketJson(row.time_limited_access);
  const messages = parseTicketJson(row.messages);
  return {
    id: row.id,
    libraryId: row.library_id,
    tenantName: row.tenant_name,
    category: row.category,
    priority: row.priority,
    subject: row.subject,
    ...(row.description != null ? { desc: row.description } : {}),
    ...(row.contact != null ? { contact: row.contact } : {}),
    ...(row.phone != null ? { phone: row.phone } : {}),
    ...(row.email != null ? { email: row.email } : {}),
    status: row.status,
    assignedTo: row.assigned_to,
    ...(row.escalated_to != null ? { escalatedTo: row.escalated_to } : {}),
    ...(escalation !== undefined ? { escalation } : {}),
    ...(row.resolution_notes != null ? { resolutionNotes: row.resolution_notes } : {}),
    ...(resolution !== undefined ? { resolution } : {}),
    ...(internalNotes !== undefined ? { internalNotes } : {}),
    ...(attachmentsList !== undefined ? { attachmentsList } : {}),
    ...(timeLimitedAccess !== undefined ? { timeLimitedAccess } : {}),
    ...(messages !== undefined ? { messages } : {}),
    replies: Number(row.replies ?? 0),
    hasAttachment: Boolean(row.has_attachment),
    slaBreach: Boolean(row.sla_breach),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function normalizeAuditMeta(meta: SupportTicketsAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%')
      ? ipCandidate
      : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSupportTicketsSearchRepository implements SupportTicketsRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async findPageAsync(query: {
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
    page: number;
    limit: number;
  }): Promise<SupportTicketsPageResult> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    const normalizedStatus = query.status?.trim();
    if (normalizedStatus && normalizedStatus.toLowerCase() !== 'all') {
      params.push(normalizedStatus);
      conditions.push(`LOWER(status) = LOWER($${params.length})`);
    }

    const normalizedPriority = query.priority?.trim();
    if (normalizedPriority && normalizedPriority.toLowerCase() !== 'all') {
      params.push(normalizedPriority);
      conditions.push(`LOWER(priority) = LOWER($${params.length})`);
    }

    const normalizedCategory = query.category?.trim();
    if (normalizedCategory && normalizedCategory.toLowerCase() !== 'all') {
      params.push(normalizedCategory);
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }

    const normalizedSearch = query.search?.trim();
    if (normalizedSearch) {
      params.push(`%${normalizedSearch}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR subject ILIKE ${p} OR tenant_name ILIKE ${p} OR assigned_to ILIKE ${p} OR category ILIKE ${p})`,
      );
    }

    const whereClause = conditions.join(' AND ');
    const offset = (query.page - 1) * query.limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_support_tickets_records WHERE ${whereClause}`,
        params,
      )) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const summaryRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status IN ('Open', 'In-Progress', 'Escalated', 'Reopened'))::int AS open_count,
           COUNT(*) FILTER (WHERE sla_breach = true)::int AS sla_breach_count,
           COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS resolved_count
         FROM public.superadmin_support_tickets_records
         WHERE deleted_at IS NULL`,
      )) as Array<{
        total: number;
        open_count: number;
        sla_breach_count: number;
        resolved_count: number;
      }>;

      const summaryRow = summaryRows[0];
      const summary: SupportTicketsSummary = {
        total: Number(summaryRow?.total ?? 0),
        openCount: Number(summaryRow?.open_count ?? 0),
        slaBreachCount: Number(summaryRow?.sla_breach_count ?? 0),
        resolvedCount: Number(summaryRow?.resolved_count ?? 0),
      };

      const pageParams = [...params, query.limit, offset];
      const itemRows = (await ds.query(
        `SELECT ${TICKET_SELECT_COLUMNS}
         FROM public.superadmin_support_tickets_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id DESC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as SupportTicketRow[];

      return {
        items: itemRows.map((row) => mapTicketRow(row)),
        total,
        page: query.page,
        limit: query.limit,
        summary,
      };
    } catch (err) {
      if (err instanceof SuperadminSupportTicketsInternalException) throw err;
      throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.QUERY_FAILED');
    }
  }

  async findByIdAsync(id: string): Promise<SupportTicketRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${TICKET_SELECT_COLUMNS}
         FROM public.superadmin_support_tickets_records
         WHERE deleted_at IS NULL AND id = $1
         LIMIT 1`,
        [id],
      )) as SupportTicketRow[];
      return rows[0] ? mapTicketRow(rows[0]) : null;
    } catch (err) {
      if (err instanceof SuperadminSupportTicketsInternalException) throw err;
      throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.QUERY_FAILED');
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
        await tx.query(
          `INSERT INTO public.superadmin_support_tickets_records (
             id, library_id, tenant_name, category, priority, subject, description,
             contact, phone, email, status, assigned_to, escalated_to, escalation,
             resolution_notes, resolution, internal_notes, attachments_list,
             time_limited_access, messages, replies, has_attachment, sla_breach,
             created_at, updated_at, deleted_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7,
             $8, $9, $10, $11, $12, $13, $14::jsonb,
             $15, $16::jsonb, $17::jsonb, $18::jsonb,
             $19::jsonb, $20::jsonb, $21, $22, $23,
             $24::timestamptz, NOW(), NULL
           )
           ON CONFLICT (id) DO UPDATE SET
             library_id = EXCLUDED.library_id,
             tenant_name = EXCLUDED.tenant_name,
             category = EXCLUDED.category,
             priority = EXCLUDED.priority,
             subject = EXCLUDED.subject,
             description = EXCLUDED.description,
             contact = EXCLUDED.contact,
             phone = EXCLUDED.phone,
             email = EXCLUDED.email,
             status = EXCLUDED.status,
             assigned_to = EXCLUDED.assigned_to,
             escalated_to = EXCLUDED.escalated_to,
             escalation = EXCLUDED.escalation,
             resolution_notes = EXCLUDED.resolution_notes,
             resolution = EXCLUDED.resolution,
             internal_notes = EXCLUDED.internal_notes,
             attachments_list = EXCLUDED.attachments_list,
             time_limited_access = EXCLUDED.time_limited_access,
             messages = EXCLUDED.messages,
             replies = EXCLUDED.replies,
             has_attachment = EXCLUDED.has_attachment,
             sla_breach = EXCLUDED.sla_breach,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            record.id,
            record.libraryId,
            record.tenantName,
            record.category,
            record.priority,
            record.subject,
            record.desc ?? null,
            record.contact ?? null,
            record.phone ?? null,
            record.email ?? null,
            record.status,
            record.assignedTo,
            record.escalatedTo ?? null,
            record.escalation ? JSON.stringify(record.escalation) : null,
            record.resolutionNotes ?? null,
            record.resolution ? JSON.stringify(record.resolution) : null,
            record.internalNotes ? JSON.stringify(record.internalNotes) : null,
            record.attachmentsList ? JSON.stringify(record.attachmentsList) : null,
            record.timeLimitedAccess ? JSON.stringify(record.timeLimitedAccess) : null,
            record.messages ? JSON.stringify(record.messages) : null,
            Number(record.replies ?? 0),
            Boolean(record.hasAttachment),
            Boolean(record.slaBreach),
            record.createdAt,
          ],
        );

        const auditableActorId = await this.resolveAuditableActorId(tx, auditMeta.actorId);
        const normalizedMeta = normalizeAuditMeta(auditMeta);
        const actionName = operation === 'create' ? 'CREATE_TICKET' : 'TRANSITION_TICKET';

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'SUPPORT_TICKET', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            actionName,
            record.id,
            normalizedMeta.requestId,
            JSON.stringify({
              ticketId: record.id,
              status: record.status,
              priority: record.priority,
              assignedTo: record.assignedTo,
              category: record.category,
            }),
            normalizedMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(record.id)
          ? record.id
          : auditableActorId ?? randomUUID();

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            `superadmin.support.tickets.${operation}`,
            outboxAggregateId,
            JSON.stringify({
              ticketId: record.id,
              actorId: auditMeta.actorId,
              status: record.status,
              priority: record.priority,
            }),
          ],
        );
      });
      return record;
    } catch (err) {
      if (err instanceof SuperadminSupportTicketsInternalException) throw err;
      throw new SuperadminSupportTicketsInternalException('SUPPORT.TICKETS.PERSIST_FAILED');
    }
  }
}
