// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin security threats (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityThreatsService -> SuperadminSecurityThreatsReadRepository -> PostgreSQL (superadmin_security_threats_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityThreatsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

@Injectable()
export class SuperadminSecurityThreatsReadRepository {
  private readonly threats = new Map<string, SecurityThreatRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityThreatsInternalException(
      'SECURITY.THREATS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security threats.',
    );
  }

  /**
   * @description Seeds security threat records strictly for offline unit test harnesses.
   */
  seed(items: readonly SecurityThreatRecord[]): void {
    this.threats.clear();
    for (const item of items) this.threats.set(item.id, item);
    this.seeded = true;
  }

  /**
   * @description Queries all non-deleted security threats from PostgreSQL.
   */
  async findAllAsync(): Promise<SecurityThreatRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_threats_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
        )) as Array<{ payload: SecurityThreatRecord }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSecurityThreatsInternalException) throw err;
        throw new SuperadminSecurityThreatsInternalException(
          'SECURITY.THREATS.QUERY_FAILED',
          'Failed to query security threats from PostgreSQL.',
        );
      }
    }
    return Array.from(this.threats.values());
  }

  /**
   * @description Upserts a security threat record in PostgreSQL.
   */
  async saveAsync(record: SecurityThreatRecord): Promise<SecurityThreatRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_threats_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return record;
      } catch (err) {
        if (err instanceof SuperadminSecurityThreatsInternalException) throw err;
        throw new SuperadminSecurityThreatsInternalException(
          'SECURITY.THREATS.PERSIST_FAILED',
          'Failed to persist security threat in PostgreSQL.',
        );
      }
    }
    this.threats.set(record.id, record);
    return record;
  }
}
