// RESPONSIBILITY: PostgreSQL-authoritative repository for security threat records, audit logs, and outbox events.
// FLOW: SuperadminSecurityThreatsService -> SuperadminSecurityThreatsReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_THREATS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-constants.js';
import {
  SuperadminSecurityThreatsConflictException,
  SuperadminSecurityThreatsInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import {
  THREAT_SELECT_COLUMNS,
  appendThreatsAuditAndOutbox,
  buildThreatsWhereClause,
  mapThreatRow,
  mapThreatsPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-helpers.js';
import type {
  SecurityThreatRecord,
  SecurityThreatStatus,
  SecurityThreatsAuditMeta,
  SecurityThreatsCounts,
  SecurityThreatsListQuery,
  SecurityThreatsListResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

const { TABLE_NAME, PAGINATION } = SUPERADMIN_SECURITY_THREATS_CONSTANTS;

@Injectable()
export class SuperadminSecurityThreatsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityThreatsInternalException(
      'SECURITY.THREATS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security threats.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async findPageAsync(query: SecurityThreatsListQuery): Promise<SecurityThreatsListResult> {
    const ds = this.assertReadableSource();
    const { whereSql, params } = buildThreatsWhereClause(query);
    const page = Math.min(PAGINATION.MAX_PAGE, Math.max(1, query.page));
    const limit = Math.min(Math.max(1, query.limit), PAGINATION.MAX_LIMIT);
    const offset = (page - 1) * limit;
    const dataParams = [...params, limit, offset];
    try {
      const [countRows, summaryRows, rows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS filtered_total FROM ${TABLE_NAME} WHERE ${whereSql}`, params) as Promise<Array<Record<string, unknown>>>,
        ds.query(
          `SELECT COUNT(*)::int AS total_all,
                  COUNT(*) FILTER (WHERE UPPER(status) = 'OPEN')::int AS open_count,
                  COUNT(*) FILTER (WHERE UPPER(status) = 'MITIGATED')::int AS mitigated_count,
                  COUNT(*) FILTER (WHERE UPPER(severity) IN ('HIGH', 'CRITICAL'))::int AS critical_count
           FROM ${TABLE_NAME} WHERE deleted_at IS NULL`,
        ) as Promise<Array<Record<string, unknown>>>,
        ds.query(
          `SELECT ${THREAT_SELECT_COLUMNS} FROM ${TABLE_NAME} WHERE ${whereSql}
           ORDER BY detected_at DESC, updated_at DESC, id DESC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
          dataParams,
        ) as Promise<Array<Record<string, unknown>>>,
      ]);
      const total = Number(countRows[0]?.filtered_total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const items = rows.map(mapThreatRow).filter((item): item is SecurityThreatRecord => item !== null);
      const s = summaryRows[0] ?? {};
      const counts: SecurityThreatsCounts = {
        total: Number(s.total_all ?? 0),
        openCount: Number(s.open_count ?? 0),
        mitigatedCount: Number(s.mitigated_count ?? 0),
        criticalCount: Number(s.critical_count ?? 0),
      };
      return { items, total, page, limit, totalPages, hasNext: page < totalPages, hasPrev: page > 1, counts };
    } catch (error) {
      mapThreatsPgError(error, 'SECURITY.THREATS.QUERY_FAILED', 'Failed to query security threats from PostgreSQL.');
    }
  }

  async findByIdAsync(id: string): Promise<SecurityThreatRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${THREAT_SELECT_COLUMNS} FROM ${TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
        [id],
      )) as Array<Record<string, unknown>>;
      return rows.length === 0 ? null : mapThreatRow(rows[0]);
    } catch (error) {
      mapThreatsPgError(error, 'SECURITY.THREATS.LOOKUP_FAILED', 'Failed to look up security threat record.');
    }
  }

  async saveAsync(threat: SecurityThreatRecord, auditMeta: SecurityThreatsAuditMeta): Promise<SecurityThreatRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        const rawInserted = await tx.query(
          `INSERT INTO ${TABLE_NAME} (
             id, severity, source_ip, description, status, detected_at,
             target_email, reason, mitigated_at, mitigated_by, updated_at, deleted_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NULL)
           ON CONFLICT (id) DO NOTHING RETURNING id`,
          [threat.id, threat.severity, threat.sourceIp, threat.description, threat.status, threat.detectedAt, threat.targetEmail ?? null, threat.reason ?? null, threat.mitigatedAt ?? null, threat.mitigatedBy ?? null],
        );
        const inserted = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : rawInserted) as Array<{ id: string }>;
        if (inserted.length === 0) {
          throw new SuperadminSecurityThreatsConflictException(
            'SECURITY.THREATS.CONFLICT',
            `Security threat '${threat.id}' already exists.`,
            'errors.conflict',
          );
        }
        await appendThreatsAuditAndOutbox(tx, 'REPORT_THREAT', threat.id, auditMeta, {
          severity: threat.severity, sourceIp: threat.sourceIp, status: threat.status, description: threat.description,
        });
      });
      return threat;
    } catch (error) {
      mapThreatsPgError(error, 'SECURITY.THREATS.SAVE_FAILED', 'Failed to persist security threat record.');
    }
  }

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
        const nextRecord: SecurityThreatRecord = { ...current, status, mitigatedAt, mitigatedBy };
        await tx.query(
          `UPDATE ${TABLE_NAME} SET status = $2, mitigated_at = $3, mitigated_by = $4, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`,
          [id, status, mitigatedAt, mitigatedBy],
        );
        await appendThreatsAuditAndOutbox(tx, status === 'MITIGATED' ? 'MITIGATE_THREAT' : 'REOPEN_THREAT', id, auditMeta, {
          previousStatus: current.status, status: nextRecord.status, sourceIp: nextRecord.sourceIp, severity: nextRecord.severity,
        });
        return nextRecord;
      });
    } catch (error) {
      mapThreatsPgError(error, 'SECURITY.THREATS.UPDATE_FAILED', 'Failed to update security threat status.');
    }
  }
}
