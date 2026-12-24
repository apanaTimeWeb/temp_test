// RESPONSIBILITY: Fail-closed PostgreSQL repository for integration-entitlements-plan-access.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository -> PostgreSQL (superadmin_integration_entitlements_records)

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  appendIntegrationsAuditAndOutbox,
  extractPgCode,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import { SuperadminIntegrationEntitlementsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-exceptions/superadmin-integration-entitlements-plan-access-exceptions.js';
import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

export interface PlanEntitlementFilter {
  readonly planCode?: string;
  readonly providerKey?: string;
  readonly allowed?: boolean;
}

const ENTITLEMENT_SELECT_COLUMNS = 'plan_code, provider_key, allowed, updated_at';

interface PlanEntitlementRow {
  readonly plan_code: string;
  readonly provider_key: string;
  readonly allowed: boolean;
  readonly updated_at: Date | string;
}

function mapEntitlementRow(row: PlanEntitlementRow): PlanProviderEntitlementRecord {
  return {
    planCode: row.plan_code,
    providerKey: row.provider_key,
    allowed: Boolean(row.allowed),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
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
        conditions.push(`plan_code = $${params.length}`);
      }
      if (filter.providerKey) {
        params.push(filter.providerKey);
        conditions.push(`provider_key = $${params.length}`);
      }
      if (filter.allowed !== undefined) {
        params.push(Boolean(filter.allowed));
        conditions.push(`allowed = $${params.length}`);
      }

      const rows = (await ds.query(
        `SELECT ${ENTITLEMENT_SELECT_COLUMNS} FROM public.superadmin_integration_entitlements_records
         WHERE ${conditions.join(' AND ')}
         ORDER BY id ASC`,
        params,
      )) as PlanEntitlementRow[];
      return rows.map((r) => mapEntitlementRow(r));
    } catch (error) {
      if (error instanceof SuperadminIntegrationEntitlementsInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATION_ENTITLEMENTS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATION_ENTITLEMENTS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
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
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = extractReturningRows<PlanEntitlementRow>(await exec(
          `INSERT INTO public.superadmin_integration_entitlements_records (id, plan_code, provider_key, allowed, updated_at)
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT (id) DO UPDATE SET
             plan_code = EXCLUDED.plan_code,
             provider_key = EXCLUDED.provider_key,
             allowed = EXCLUDED.allowed,
             updated_at = NOW()
           WHERE public.superadmin_integration_entitlements_records.deleted_at IS NULL
           RETURNING ${ENTITLEMENT_SELECT_COLUMNS}`,
          [key, record.planCode, record.providerKey, Boolean(record.allowed)],
        ));
        if (!rows[0]) {
          throw new ConflictException({
            errorCode: 'INTEGRATION_ENTITLEMENTS.CONFLICT_DELETED',
            message: 'Integration entitlement record is soft-deleted and cannot be updated.',
          });
        }
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'INTEGRATION_ENTITLEMENT_UPSERT',
          eventType: 'INTEGRATION.ENTITLEMENT.UPDATED',
          resourceType: 'integration_plan_entitlement',
          resourceId: key,
          newValue: {
            planCode: record.planCode,
            providerKey: record.providerKey,
            allowed: record.allowed,
          },
        });
        return mapEntitlementRow(rows[0]);
      });
    } catch (error) {
      if (error instanceof SuperadminIntegrationEntitlementsInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATION_ENTITLEMENTS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATION_ENTITLEMENTS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationEntitlementsInternalException(
        'INTEGRATION_ENTITLEMENTS.SAVE_FAILED',
        'Failed to persist integration entitlement to PostgreSQL.',
      );
    }
  }
}
