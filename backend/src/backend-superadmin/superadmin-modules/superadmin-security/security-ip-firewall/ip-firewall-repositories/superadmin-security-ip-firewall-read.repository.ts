// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin IP firewall rules (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository -> PostgreSQL (superadmin_security_ip_firewall_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminSecurityIpFirewallInternalException,
  SuperadminSecurityIpFirewallNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import type {
  IpFirewallAuditMeta,
  IpFirewallCounts,
  IpFirewallPageQuery,
  IpFirewallPaginationMeta,
  IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const IP_FIREWALL_SELECT_COLUMNS = 'id, cidr, action, reason, created_at';

interface IpFirewallRow {
  readonly id: string;
  readonly cidr: string;
  readonly action: IpFirewallRuleRecord['action'];
  readonly reason: string;
  readonly created_at: Date | string;
}

function mapIpFirewallRow(row: IpFirewallRow): IpFirewallRuleRecord {
  return {
    id: row.id,
    cidr: row.cidr,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function normalizeAuditMeta(meta: IpFirewallAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSecurityIpFirewallReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityIpFirewallInternalException(
      'SECURITY.IP_FIREWALL.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for IP firewall rules.',
    );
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
    resourceId: string,
    meta: IpFirewallAuditMeta,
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
         'IP_FIREWALL_RULE', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        resourceId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(resourceId)
      ? resourceId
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
        `superadmin.security.ip_firewall.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Queries paginated non-deleted IP firewall rules and action summary counts from PostgreSQL.
   */
  async findPageAsync(query: IpFirewallPageQuery): Promise<{
    items: IpFirewallRuleRecord[];
    meta: IpFirewallPaginationMeta;
    counts: IpFirewallCounts;
  }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, query.page);
    const limit = Math.min(100, Math.max(1, query.limit));
    const offset = (page - 1) * limit;

    try {
      const countsRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE UPPER(action) = 'BLOCK')::int AS blocked,
           COUNT(*) FILTER (WHERE UPPER(action) = 'ALLOW')::int AS allowed
         FROM public.superadmin_security_ip_firewall_records
         WHERE deleted_at IS NULL`,
      )) as Array<{ total: number; blocked: number; allowed: number }>;

      const counts: IpFirewallCounts = {
        total: Number(countsRows[0]?.total ?? 0),
        blocked: Number(countsRows[0]?.blocked ?? 0),
        allowed: Number(countsRows[0]?.allowed ?? 0),
      };

      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];

      if (query.action === 'BLOCK' || query.action === 'ALLOW') {
        params.push(query.action);
        conditions.push(`UPPER(action) = $${params.length}`);
      }

      if (query.search?.trim()) {
        params.push(`%${escapeLikePattern(query.search.trim())}%`);
        conditions.push(
          `(cidr ILIKE $${params.length} ESCAPE '\\' OR reason ILIKE $${params.length} ESCAPE '\\')`,
        );
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;
      const filteredCountRows = (await ds.query(
        `SELECT COUNT(*)::int AS total
         FROM public.superadmin_security_ip_firewall_records
         ${whereClause}`,
        params,
      )) as Array<{ total: number }>;

      const total = Number(filteredCountRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT ${IP_FIREWALL_SELECT_COLUMNS}
         FROM public.superadmin_security_ip_firewall_records
         ${whereClause}
         ORDER BY updated_at DESC, id DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as IpFirewallRow[];

      return {
        items: rows.map((r) => mapIpFirewallRow(r)),
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        counts,
      };
    } catch (err) {
      if (err instanceof SuperadminSecurityIpFirewallInternalException) throw err;
      throw new SuperadminSecurityIpFirewallInternalException(
        'SECURITY.IP_FIREWALL.QUERY_FAILED',
        'Failed to query IP firewall rules from PostgreSQL.',
      );
    }
  }

  /**
   * @description Upserts an IP firewall rule record into PostgreSQL with atomic audit & outbox entries.
   */
  async saveAsync(
    record: IpFirewallRuleRecord,
    auditMeta: IpFirewallAuditMeta,
  ): Promise<IpFirewallRuleRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_ip_firewall_records (id, cidr, action, reason, created_at, updated_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5::timestamptz, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET
             cidr = EXCLUDED.cidr,
             action = EXCLUDED.action,
             reason = EXCLUDED.reason,
             updated_at = NOW(),
             deleted_at = NULL`,
          [record.id, record.cidr, record.action, record.reason, record.createdAt],
        );
        await this.appendAuditAndOutbox(tx, 'IP_FIREWALL_RULE_CREATED', record.id, auditMeta, {
          cidr: record.cidr,
          action: record.action,
          reason: record.reason,
        });
      });
      return record;
    } catch (err) {
      if (err instanceof SuperadminSecurityIpFirewallInternalException) throw err;
      throw new SuperadminSecurityIpFirewallInternalException(
        'SECURITY.IP_FIREWALL.PERSIST_FAILED',
        'Failed to persist IP firewall rule in PostgreSQL.',
      );
    }
  }

  /**
   * @description Soft-deletes an IP firewall rule record from PostgreSQL with atomic audit & outbox entries.
   */
  async deleteByIdAsync(
    id: string,
    auditMeta: IpFirewallAuditMeta,
  ): Promise<{ deleted: true; id: string }> {
    const cleanId = id.trim();
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `UPDATE public.superadmin_security_ip_firewall_records
           SET deleted_at = NOW(), updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL
           RETURNING id`,
          [cleanId],
        )) as Array<{ id: string }>;
        if (rows.length === 0) {
          throw new SuperadminSecurityIpFirewallNotFoundException(
            'SECURITY.IP_FIREWALL.RULE_NOT_FOUND',
            `IP firewall rule ${cleanId} was not found.`,
          );
        }
        await this.appendAuditAndOutbox(tx, 'IP_FIREWALL_RULE_DELETED', rows[0].id, auditMeta, {
          deleted: true,
        });
        return { deleted: true as const, id: rows[0].id };
      });
    } catch (err) {
      if (
        err instanceof SuperadminSecurityIpFirewallNotFoundException ||
        err instanceof SuperadminSecurityIpFirewallInternalException
      ) {
        throw err;
      }
      throw new SuperadminSecurityIpFirewallInternalException(
        'SECURITY.IP_FIREWALL.DELETE_FAILED',
        'Failed to delete IP firewall rule from PostgreSQL.',
      );
    }
  }
}
