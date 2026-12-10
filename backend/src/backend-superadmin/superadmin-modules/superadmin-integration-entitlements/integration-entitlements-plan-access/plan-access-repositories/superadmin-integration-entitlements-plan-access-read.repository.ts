// RESPONSIBILITY: Persists and queries plan-provider entitlements in PostgreSQL.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository -> PostgreSQL (superadmin_integration_entitlements_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessReadRepository {
  private readonly entitlements = new Map<string, PlanProviderEntitlementRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_integration_entitlements_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_integration_entitlements_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<PlanProviderEntitlementRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_integration_entitlements_records WHERE deleted_at IS NULL ORDER BY id ASC`,
      )) as Array<{ payload: PlanProviderEntitlementRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    return Array.from(this.entitlements.values());
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(key: string, record: PlanProviderEntitlementRecord): Promise<PlanProviderEntitlementRecord> {
    this.entitlements.set(key, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_integration_entitlements_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [key, JSON.stringify(record)],
      );
    }
    return record;
  }
}
