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

const THREAT_SELECT_COLUMNS =
  'id, severity, source_ip, description, status, detected_at, target_email, reason, mitigated_at, mitigated_by, updated_at';

function mapThreatRow(row: Record<string, unknown>): SecurityThreatRecord | null {
  const id = typeof row.id === 'string' && row.id.trim().length > 0 ? row.id : '';
  if (!id) return null;

  const rawSeverity = String(row.severity ?? 'MEDIUM').toUpperCase();
  const severity: SecurityThreatRecord['severity'] =
    rawSeverity === 'LOW' || rawSeverity === 'MEDIUM' || rawSeverity === 'HIGH' || rawSeverity === 'CRITICAL'
      ? rawSeverity
      : 'MEDIUM';

  const rawStatus = String(row.status ?? 'OPEN').toUpperCase();
  const status: SecurityThreatStatus = rawStatus === 'MITIGATED' ? 'MITIGATED' : 'OPEN';

  return {
    id,
    severity,
    sourceIp: typeof row.source_ip === 'string' ? row.source_ip : '',
    description: typeof row.description === 'string' ? row.description : '',
    status,
    detectedAt:
      typeof row.detected_at === 'string' && row.detected_at.trim().length > 0
        ? row.detected_at
        : typeof row.updated_at === 'string'
          ? row.updated_at
          : row.updated_at instanceof Date
            ? row.updated_at.toISOString()
            : new Date().toISOString(),
    targetEmail: typeof row.target_email === 'string' ? row.target_email : null,
    reason: typeof row.reason === 'string' ? row.reason : null,
    mitigatedAt: typeof row.mitigated_at === 'string' ? row.mitigated_at : null,
    mitigatedBy: typeof row.mitigated_by === 'string' ? row.mitigated_by : null,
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
      whereClauses.push(`UPPER(severity) = $${params.length}`);
    }

    if (query.status !== 'ALL') {
      params.push(query.status);
      whereClauses.push(`UPPER(status) = $${params.length}`);
    }

    const search = query.search.trim();
    if (search.length > 0) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      whereClauses.push(
        `(source_ip ILIKE ${p} OR description ILIKE ${p} OR COALESCE(target_email, '') ILIKE ${p} OR COALESCE(reason, '') ILIKE ${p})`,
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
           COUNT(*) FILTER (WHERE UPPER(status) = 'OPEN')::int AS open_count,
           COUNT(*) FILTER (WHERE UPPER(status) = 'MITIGATED')::int AS mitigated_count,
           COUNT(*) FILTER (WHERE UPPER(severity) IN ('HIGH', 'CRITICAL'))::int AS critical_count
         FROM ${TABLE_NAME}
         WHERE deleted_at IS NULL`,
      )) as Array<Record<string, unknown>>;

      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT ${THREAT_SELECT_COLUMNS}
         FROM ${TABLE_NAME}
         WHERE ${whereSql}
         ORDER BY detected_at DESC, updated_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as Array<Record<string, unknown>>;

      const items = rows
        .map(mapThreatRow)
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
        `SELECT ${THREAT_SELECT_COLUMNS} FROM ${TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
        [id],
      )) as Array<Record<string, unknown>>;
      if (rows.length === 0) return null;
      return mapThreatRow(rows[0]);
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
          `INSERT INTO ${TABLE_NAME} (
             id, severity, source_ip, description, status, detected_at,
             target_email, reason, mitigated_at, mitigated_by, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET
             severity = EXCLUDED.severity,
             source_ip = EXCLUDED.source_ip,
             description = EXCLUDED.description,
             status = EXCLUDED.status,
             detected_at = EXCLUDED.detected_at,
             target_email = EXCLUDED.target_email,
             reason = EXCLUDED.reason,
             mitigated_at = EXCLUDED.mitigated_at,
             mitigated_by = EXCLUDED.mitigated_by,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            threat.id,
            threat.severity,
            threat.sourceIp,
            threat.description,
            threat.status,
            threat.detectedAt,
            threat.targetEmail ?? null,
            threat.reason ?? null,
            threat.mitigatedAt ?? null,
            threat.mitigatedBy ?? null,
          ],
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
          `SELECT ${THREAT_SELECT_COLUMNS} FROM ${TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`,
          [id],
        )) as Array<Record<string, unknown>>;
        if (rows.length === 0) return null;
        const current = mapThreatRow(rows[0]);
        if (!current) return null;

        const mitigatedAt = status === 'MITIGATED' ? new Date().toISOString() : null;
        const mitigatedBy = status === 'MITIGATED' ? auditMeta.actorId : null;
        const nextRecord: SecurityThreatRecord = {
          ...current,
          status,
          mitigatedAt,
          mitigatedBy,
        };

        await tx.query(
          `UPDATE ${TABLE_NAME}
           SET status = $2,
               mitigated_at = $3,
               mitigated_by = $4,
               updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL`,
          [id, status, mitigatedAt, mitigatedBy],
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
