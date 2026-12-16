// RESPONSIBILITY: Fail-closed PostgreSQL repository for integration-entitlements-plan-access.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository -> PostgreSQL (superadmin_integration_entitlements_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import { SuperadminIntegrationEntitlementsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-exceptions/superadmin-integration-entitlements-plan-access-exceptions.js';
import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

export interface PlanEntitlementFilter {
  readonly planCode?: string;
  readonly providerKey?: string;
  readonly allowed?: boolean;
}

@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminIntegrationEntitlementsInternalException(
        'INTEGRATION_ENTITLEMENTS.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integration entitlements.',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Queries plan-provider entitlements with optional filtering from PostgreSQL.
   */
  async findAllAsync(filter: PlanEntitlementFilter = {}): Promise<PlanProviderEntitlementRecord[]> {
    const ds = this.assertDataSource();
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

  /**
   * @description Persists a plan-provider entitlement record in PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    key: string,
    record: PlanProviderEntitlementRecord,
    actor?: { actorId?: string; roleId?: string },
  ): Promise<PlanProviderEntitlementRecord> {
    const ds = this.assertDataSource();
    try {
      await runInIntegrationsTransaction(ds, async (exec) => {
        await exec(
          `INSERT INTO public.superadmin_integration_entitlements_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [key, JSON.stringify(record)],
        );
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'INTEGRATION_ENTITLEMENT_UPSERT',
          eventType: 'superadmin.integration_entitlement.updated',
          resourceType: 'integration_plan_entitlement',
          resourceId: key,
          newValue: {
            planCode: record.planCode,
            providerKey: record.providerKey,
            allowed: record.allowed,
          },
        });
      });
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
}
