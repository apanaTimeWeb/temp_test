// RESPONSIBILITY: Fail-closed PostgreSQL repository for integration-entitlements-plan-access.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository -> PostgreSQL (superadmin_integration_entitlements_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationEntitlementsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-exceptions/superadmin-integration-entitlements-plan-access-exceptions.js';
import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

export interface PlanEntitlementFilter {
  readonly planCode?: string;
  readonly providerKey?: string;
  readonly allowed?: boolean;
}

@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessReadRepository {
  private readonly entitlements = new Map<string, PlanProviderEntitlementRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminIntegrationEntitlementsInternalException(
      'INTEGRATION_ENTITLEMENTS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for integration entitlements.',
    );
  }

  seed(records: readonly PlanProviderEntitlementRecord[]): void {
    this.entitlements.clear();
    for (const record of records) {
      this.entitlements.set(`${record.planCode}:${record.providerKey}`, record);
    }
    this.seeded = true;
  }

  /**
   * @description Queries plan-provider entitlements with optional filtering.
   */
  async findAllAsync(filter: PlanEntitlementFilter = {}): Promise<PlanProviderEntitlementRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.planCode) {
          params.push(filter.planCode);
          conditions.push(`payload->>'planCode' = $${params.length}`);
        }
        if (filter.providerKey) {
          params.push(filter.providerKey);
          conditions.push(`payload->>'providerKey' = $${params.length}`);
        }
        if (filter.allowed !== undefined) {
          params.push(String(filter.allowed));
          conditions.push(`payload->>'allowed' = $${params.length}`);
        }

        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_integration_entitlements_records
           WHERE ${conditions.join(' AND ')}
           ORDER BY id ASC`,
          params,
        )) as Array<{ payload: PlanProviderEntitlementRecord }>;
        return rows.map((r) => r.payload);
      } catch (error) {
        if (error instanceof SuperadminIntegrationEntitlementsInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationEntitlementsInternalException(
          'INTEGRATION_ENTITLEMENTS.QUERY_FAILED',
          'Failed to query integration entitlements from PostgreSQL.',
        );
      }
    }

    return Array.from(this.entitlements.values()).filter((item) => {
      if (filter.planCode && item.planCode !== filter.planCode) return false;
      if (filter.providerKey && item.providerKey !== filter.providerKey) return false;
      if (filter.allowed !== undefined && item.allowed !== filter.allowed) return false;
      return true;
    });
  }

  /**
   * @description Persists a plan-provider entitlement record in PostgreSQL.
   */
  async saveAsync(key: string, record: PlanProviderEntitlementRecord): Promise<PlanProviderEntitlementRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_integration_entitlements_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [key, JSON.stringify(record)],
        );
        return record;
      } catch (error) {
        if (error instanceof SuperadminIntegrationEntitlementsInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationEntitlementsInternalException(
          'INTEGRATION_ENTITLEMENTS.SAVE_FAILED',
          'Failed to persist integration entitlement to PostgreSQL.',
        );
      }
    }
    this.entitlements.set(key, record);
    return record;
  }
}
