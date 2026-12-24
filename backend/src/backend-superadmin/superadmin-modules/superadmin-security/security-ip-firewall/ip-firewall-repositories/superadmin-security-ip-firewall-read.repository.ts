// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin IP firewall rules (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository -> PostgreSQL (superadmin_security_ip_firewall_records, audit_logs, outbox_events)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-constants.js';
import { SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-events.constants.js';
import {
  SuperadminSecurityIpFirewallConflictException,
  SuperadminSecurityIpFirewallInternalException,
  SuperadminSecurityIpFirewallNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import {
  IP_FIREWALL_SELECT_COLUMNS,
  appendIpFirewallAuditAndOutbox,
  buildIpFirewallWhere,
  mapIpFirewallPgError,
  mapIpFirewallRow,
  type IpFirewallRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-helpers.js';

import type {
  IpFirewallAuditMeta,
  IpFirewallCounts,
  IpFirewallPageQuery,
  IpFirewallPaginationMeta,
  IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

const { ERROR_CODES, MAX_LIMIT } = SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS;

@Injectable()
export class SuperadminSecurityIpFirewallReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityIpFirewallInternalException(
      ERROR_CODES.DATASOURCE_UNAVAILABLE,
      'Authoritative PostgreSQL DataSource is not initialized for IP firewall rules.',
    );
  }

  /** Queries paginated non-deleted IP firewall rules and action summary counts from PostgreSQL. */
  async findPageAsync(query: IpFirewallPageQuery): Promise<{
    items: IpFirewallRuleRecord[];
    meta: IpFirewallPaginationMeta;
    counts: IpFirewallCounts;
  }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, query.page);
    const limit = Math.min(MAX_LIMIT, Math.max(1, query.limit));
    const offset = (page - 1) * limit;
    const { whereClause, params } = buildIpFirewallWhere(query);

    try {
      const [countsRows, filteredCountRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE UPPER(action) = 'BLOCK')::int AS blocked, COUNT(*) FILTER (WHERE UPPER(action) = 'ALLOW')::int AS allowed FROM public.superadmin_security_ip_firewall_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ total: number; blocked: number; allowed: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_security_ip_firewall_records ${whereClause}`,
          params,
        ) as Promise<Array<{ total: number }>>,
      ]);

      const total = Number(filteredCountRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT ${IP_FIREWALL_SELECT_COLUMNS} FROM public.superadmin_security_ip_firewall_records ${whereClause} ORDER BY updated_at DESC, id DESC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as IpFirewallRow[];

      return {
        items: rows.map((r) => mapIpFirewallRow(r)),
        meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
        counts: {
          total: Number(countsRows[0]?.total ?? 0),
          blocked: Number(countsRows[0]?.blocked ?? 0),
          allowed: Number(countsRows[0]?.allowed ?? 0),
        },
      };
    } catch (err) {
      throw mapIpFirewallPgError(err, ERROR_CODES.QUERY_FAILED, 'Failed to query IP firewall rules from PostgreSQL.');
    }
  }

  /** Inserts a new IP firewall rule without resurrecting soft-deleted rows (409 on conflict). */
  async saveAsync(record: IpFirewallRuleRecord, auditMeta: IpFirewallAuditMeta): Promise<IpFirewallRuleRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `INSERT INTO public.superadmin_security_ip_firewall_records (id, cidr, action, reason, created_at, updated_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5::timestamptz, NOW(), NULL)
           ON CONFLICT (id) DO NOTHING
           RETURNING id`,
          [record.id, record.cidr, record.action, record.reason, record.createdAt],
        );
        const inserted = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ id: string }>;
        if (inserted.length === 0) {
          throw new SuperadminSecurityIpFirewallConflictException(
            ERROR_CODES.CONFLICT,
            `IP firewall rule ${record.id} already exists.`,
          );
        }
        await appendIpFirewallAuditAndOutbox(tx, SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS.RULE_CREATED, record.id, auditMeta, {
          cidr: record.cidr,
          action: record.action,
          reason: record.reason,
        });
      });
      return record;
    } catch (err) {
      throw mapIpFirewallPgError(err, ERROR_CODES.PERSIST_FAILED, 'Failed to persist IP firewall rule in PostgreSQL.');
    }
  }

  /** Soft-deletes an IP firewall rule record from PostgreSQL with atomic audit & outbox entries. */
  async deleteByIdAsync(id: string, auditMeta: IpFirewallAuditMeta): Promise<{ deleted: true; id: string }> {
    const cleanId = id.trim();
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `UPDATE public.superadmin_security_ip_firewall_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [cleanId],
        );
        const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ id: string }>;
        if (rows.length === 0) {
          throw new SuperadminSecurityIpFirewallNotFoundException(
            ERROR_CODES.RULE_NOT_FOUND,
            `IP firewall rule ${cleanId} was not found.`,
          );
        }
        await appendIpFirewallAuditAndOutbox(tx, SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS.RULE_DELETED, rows[0].id, auditMeta, {
          deleted: true,
        });
        return { deleted: true as const, id: rows[0].id };
      });
    } catch (err) {
      throw mapIpFirewallPgError(err, ERROR_CODES.DELETE_FAILED, 'Failed to delete IP firewall rule from PostgreSQL.');
    }
  }
}
