// RESPONSIBILITY: PostgreSQL-authoritative repository for security threat records, audit logs, and outbox events.
// FLOW: SuperadminSecurityThreatsService -> SuperadminSecurityThreatsReadRepository -> PostgreSQL (superadmin_security_threats_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSecurityThreatsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import type {
  SecurityThreatRecord,
  SecurityThreatStatus,
  SecurityThreatsAuditMeta,
  SecurityThreatsCounts,
  SecurityThreatsListQuery,
  SecurityThreatsListResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

const TABLE_NAME = 'public.superadmin_security_threats_records';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: SecurityThreatsAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

function parseThreatPayload(row: Record<string, unknown>): SecurityThreatRecord | null {
  const raw = row.payload;
  const p =
    typeof raw === 'string'
      ? (JSON.parse(raw) as Record<string, unknown>)
      : raw && typeof raw === 'object'
        ? (raw as Record<string, unknown>)
        : null;
  if (!p) return null;

  const id = typeof row.id === 'string' && row.id.trim().length > 0
    ? row.id
    : typeof p.id === 'string'
      ? p.id
      : '';
  if (!id) return null;

  const rawSeverity = String(p.severity ?? 'MEDIUM').toUpperCase();
  const severity: SecurityThreatRecord['severity'] =
    rawSeverity === 'LOW' || rawSeverity === 'MEDIUM' || rawSeverity === 'HIGH' || rawSeverity === 'CRITICAL'
      ? rawSeverity
      : 'MEDIUM';

  const rawStatus = String(p.status ?? 'OPEN').toUpperCase();
  const status: SecurityThreatStatus = rawStatus === 'MITIGATED' ? 'MITIGATED' : 'OPEN';

  return {
    id,
    severity,
    sourceIp: typeof p.sourceIp === 'string' ? p.sourceIp : '',
    description: typeof p.description === 'string' ? p.description : '',
    status,
    detectedAt:
      typeof p.detectedAt === 'string' && p.detectedAt.trim().length > 0
        ? p.detectedAt
        : typeof row.updated_at === 'string'
          ? row.updated_at
          : row.updated_at instanceof Date
            ? row.updated_at.toISOString()
            : new Date().toISOString(),
    targetEmail: typeof p.targetEmail === 'string' ? p.targetEmail : null,
    reason: typeof p.reason === 'string' ? p.reason : null,
    mitigatedAt: typeof p.mitigatedAt === 'string' ? p.mitigatedAt : null,
    mitigatedBy: typeof p.mitigatedBy === 'string' ? p.mitigatedBy : null,
  };
}

@Injectable()
export class SuperadminSecurityThreatsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityThreatsInternalException(
      'SECURITY.THREATS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security threats.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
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

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    threatId: string,
    meta: SecurityThreatsAuditMeta,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'SECURITY_THREAT', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        threatId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(threatId) ? threatId : auditableActorId ?? randomUUID();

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
        `superadmin.security.threats.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId: threatId, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Lists filtered, paginated security threats and platform threat counts from PostgreSQL.
   */
  async findPageAsync(query: SecurityThreatsListQuery): Promise<SecurityThreatsListResult> {
    const ds = this.assertReadableSource();
    const whereClauses: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    if (query.severity !== 'ALL') {
      params.push(query.severity);
      whereClauses.push(`UPPER(COALESCE(payload->>'severity', '')) = $${params.length}`);
    }

    if (query.status !== 'ALL') {
      params.push(query.status);
      whereClauses.push(`UPPER(COALESCE(payload->>'status', 'OPEN')) = $${params.length}`);
    }

    const search = query.search.trim();
    if (search.length > 0) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      whereClauses.push(
        `(COALESCE(payload->>'sourceIp', '') ILIKE ${p} OR COALESCE(payload->>'description', '') ILIKE ${p} OR COALESCE(payload->>'targetEmail', '') ILIKE ${p} OR COALESCE(payload->>'reason', '') ILIKE ${p})`,
      );
    }

    const whereSql = whereClauses.join(' AND ');
    const page = Math.max(1, query.page);
    const limit = Math.min(Math.max(1, query.limit), 100);
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS filtered_total FROM ${TABLE_NAME} WHERE ${whereSql}`,
        params,
      )) as Array<Record<string, unknown>>;

      const total = Number(countRows[0]?.filtered_total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));

      const summaryRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total_all,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'status', 'OPEN')) = 'OPEN')::int AS open_count,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'status', 'OPEN')) = 'MITIGATED')::int AS mitigated_count,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'severity', '')) IN ('HIGH', 'CRITICAL'))::int AS critical_count
         FROM ${TABLE_NAME}
         WHERE deleted_at IS NULL`,
      )) as Array<Record<string, unknown>>;

      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT id, payload, updated_at
         FROM ${TABLE_NAME}
         WHERE ${whereSql}
         ORDER BY COALESCE(payload->>'detectedAt', '') DESC, updated_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as Array<Record<string, unknown>>;

      const items = rows
        .map(parseThreatPayload)
        .filter((item): item is SecurityThreatRecord => item !== null);

      const summaryRow = summaryRows[0] ?? {};
      const counts: SecurityThreatsCounts = {
        total: Number(summaryRow.total_all ?? 0),
        openCount: Number(summaryRow.open_count ?? 0),
        mitigatedCount: Number(summaryRow.mitigated_count ?? 0),
        criticalCount: Number(summaryRow.critical_count ?? 0),
      };

      return {
        items,
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        counts,
      };
    } catch (error) {
      if (error instanceof SuperadminSecurityThreatsInternalException) {
        throw error;
      }
      throw new SuperadminSecurityThreatsInternalException(
        'SECURITY.THREATS.QUERY_FAILED',
        error instanceof Error ? error.message : 'Security threats query failed.',
      );
    }
  }

  /**
   * @description Reads a single non-deleted security threat record by ID.
   */
  async findByIdAsync(id: string): Promise<SecurityThreatRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT id, payload, updated_at FROM ${TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
        [id],
      )) as Array<Record<string, unknown>>;
      if (rows.length === 0) return null;
      return parseThreatPayload(rows[0]);
    } catch (error) {
      throw new SuperadminSecurityThreatsInternalException(
        'SECURITY.THREATS.LOOKUP_FAILED',
        error instanceof Error ? error.message : 'Security threat lookup failed.',
      );
    }
  }

  /**
   * @description Atomically persists a reported threat record plus audit log and outbox event.
   */
  async saveAsync(threat: SecurityThreatRecord, auditMeta: SecurityThreatsAuditMeta): Promise<SecurityThreatRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO ${TABLE_NAME} (id, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET
             payload = EXCLUDED.payload,
             updated_at = NOW(),
             deleted_at = NULL`,
          [threat.id, JSON.stringify(threat)],
        );

        await this.appendAuditAndOutbox(tx, 'REPORT_THREAT', threat.id, auditMeta, {
          severity: threat.severity,
          sourceIp: threat.sourceIp,
          status: threat.status,
          description: threat.description,
        });
      });
      return threat;
    } catch (error) {
      if (error instanceof SuperadminSecurityThreatsInternalException) {
        throw error;
      }
      throw new SuperadminSecurityThreatsInternalException(
        'SECURITY.THREATS.SAVE_FAILED',
        error instanceof Error ? error.message : 'Failed to persist security threat record.',
      );
    }
  }

  /**
   * @description Atomically transitions an existing threat record status and records audit/outbox entries.
   */
  async updateStatusAsync(
    id: string,
    status: SecurityThreatStatus,
    auditMeta: SecurityThreatsAuditMeta,
  ): Promise<SecurityThreatRecord | null> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `SELECT id, payload, updated_at FROM ${TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`,
          [id],
        )) as Array<Record<string, unknown>>;
        if (rows.length === 0) return null;
        const current = parseThreatPayload(rows[0]);
        if (!current) return null;

        const nextRecord: SecurityThreatRecord = {
          ...current,
          status,
          mitigatedAt: status === 'MITIGATED' ? new Date().toISOString() : null,
          mitigatedBy: status === 'MITIGATED' ? auditMeta.actorId : null,
        };

        await tx.query(
          `UPDATE ${TABLE_NAME}
           SET payload = $2::jsonb, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL`,
          [id, JSON.stringify(nextRecord)],
        );

        await this.appendAuditAndOutbox(
          tx,
          status === 'MITIGATED' ? 'MITIGATE_THREAT' : 'REOPEN_THREAT',
          id,
          auditMeta,
          {
            previousStatus: current.status,
            status: nextRecord.status,
            sourceIp: nextRecord.sourceIp,
            severity: nextRecord.severity,
          },
        );

        return nextRecord;
      });
    } catch (error) {
      if (error instanceof SuperadminSecurityThreatsInternalException) {
        throw error;
      }
      throw new SuperadminSecurityThreatsInternalException(
        'SECURITY.THREATS.UPDATE_FAILED',
        error instanceof Error ? error.message : 'Failed to update security threat status.',
      );
    }
  }
}
