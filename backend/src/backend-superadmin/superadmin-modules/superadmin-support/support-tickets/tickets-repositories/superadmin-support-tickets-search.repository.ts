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
      conditions.push(`LOWER(COALESCE(payload->>'status', '')) = LOWER($${params.length})`);
    }

    const normalizedPriority = query.priority?.trim();
    if (normalizedPriority && normalizedPriority.toLowerCase() !== 'all') {
      params.push(normalizedPriority);
      conditions.push(`LOWER(COALESCE(payload->>'priority', '')) = LOWER($${params.length})`);
    }

    const normalizedCategory = query.category?.trim();
    if (normalizedCategory && normalizedCategory.toLowerCase() !== 'all') {
      params.push(normalizedCategory);
      conditions.push(`LOWER(COALESCE(payload->>'category', '')) = LOWER($${params.length})`);
    }

    const normalizedSearch = query.search?.trim();
    if (normalizedSearch) {
      params.push(`%${normalizedSearch}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR COALESCE(payload->>'subject', '') ILIKE ${p} OR COALESCE(payload->>'tenantName', '') ILIKE ${p} OR COALESCE(payload->>'assignedTo', '') ILIKE ${p} OR COALESCE(payload->>'category', '') ILIKE ${p})`,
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
           COUNT(*) FILTER (WHERE COALESCE(payload->>'status', 'Open') IN ('Open', 'In-Progress', 'Escalated', 'Reopened'))::int AS open_count,
           COUNT(*) FILTER (WHERE LOWER(COALESCE(payload->>'slaBreach', 'false')) = 'true')::int AS sla_breach_count,
           COUNT(*) FILTER (WHERE COALESCE(payload->>'status', '') IN ('Resolved', 'Closed'))::int AS resolved_count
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
        `SELECT payload
         FROM public.superadmin_support_tickets_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id DESC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as Array<{ payload: SupportTicketRecord }>;

      return {
        items: itemRows.map((row) => row.payload),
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
        `SELECT payload
         FROM public.superadmin_support_tickets_records
         WHERE deleted_at IS NULL AND id = $1
         LIMIT 1`,
        [id],
      )) as Array<{ payload: SupportTicketRecord }>;
      return rows[0]?.payload ?? null;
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
          `INSERT INTO public.superadmin_support_tickets_records (id, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [record.id, JSON.stringify(record)],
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
