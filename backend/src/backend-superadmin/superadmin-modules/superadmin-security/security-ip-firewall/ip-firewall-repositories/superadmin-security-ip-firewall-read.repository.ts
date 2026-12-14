// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin IP firewall rules (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository -> PostgreSQL (superadmin_security_ip_firewall_records)

import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityIpFirewallInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import type { IpFirewallRuleRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

@Injectable()
export class SuperadminSecurityIpFirewallReadRepository {
  private readonly rules = new Map<string, IpFirewallRuleRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityIpFirewallInternalException(
      'SECURITY.IP_FIREWALL.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for IP firewall rules.',
    );
  }

  /**
   * @description Seeds IP firewall rule records strictly for offline unit test harnesses.
   */
  seed(items: readonly IpFirewallRuleRecord[]): void {
    this.rules.clear();
    for (const rule of items) this.rules.set(rule.id, rule);
    this.seeded = true;
  }

  /**
   * @description Queries all non-deleted IP firewall rules from PostgreSQL.
   */
  async findAllAsync(): Promise<IpFirewallRuleRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_ip_firewall_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
        )) as Array<{ payload: IpFirewallRuleRecord }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSecurityIpFirewallInternalException) throw err;
        throw new SuperadminSecurityIpFirewallInternalException(
          'SECURITY.IP_FIREWALL.QUERY_FAILED',
          'Failed to query IP firewall rules from PostgreSQL.',
        );
      }
    }
    return Array.from(this.rules.values());
  }

  /**
   * @description Upserts an IP firewall rule record into PostgreSQL.
   */
  async saveAsync(record: IpFirewallRuleRecord): Promise<IpFirewallRuleRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_ip_firewall_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return record;
      } catch (err) {
        if (err instanceof SuperadminSecurityIpFirewallInternalException) throw err;
        throw new SuperadminSecurityIpFirewallInternalException(
          'SECURITY.IP_FIREWALL.PERSIST_FAILED',
          'Failed to persist IP firewall rule in PostgreSQL.',
        );
      }
    }
    this.rules.set(record.id, record);
    return record;
  }

  /**
   * @description Soft-deletes an IP firewall rule record from PostgreSQL.
   */
  async deleteByIdAsync(id: string): Promise<{ deleted: true; id: string }> {
    const cleanId = id.trim();
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `UPDATE public.superadmin_security_ip_firewall_records
           SET deleted_at = NOW(), updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL
           RETURNING id`,
          [cleanId],
        )) as Array<{ id: string }>;
        if (rows.length === 0) {
          throw new NotFoundException('SECURITY.IP_FIREWALL.RULE_NOT_FOUND');
        }
        return { deleted: true, id: rows[0].id };
      } catch (err) {
        if (err instanceof NotFoundException || err instanceof SuperadminSecurityIpFirewallInternalException) {
          throw err;
        }
        throw new SuperadminSecurityIpFirewallInternalException(
          'SECURITY.IP_FIREWALL.DELETE_FAILED',
          'Failed to delete IP firewall rule from PostgreSQL.',
        );
      }
    }
    if (!this.rules.delete(cleanId)) {
      throw new NotFoundException('SECURITY.IP_FIREWALL.RULE_NOT_FOUND');
    }
    return { deleted: true, id: cleanId };
  }
}
