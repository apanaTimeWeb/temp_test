// RESPONSIBILITY: Persistence layer for api-rate-limits-policy: parameterized PostgreSQL access on superadmin_api_rate_limits_records (no runtime DDL or in-memory Map fallback).
// FLOW: SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository -> PostgreSQL (public.superadmin_api_rate_limits_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import type { SuperadminApiRateLimitPlanCode } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import { SuperadminApiRateLimitsPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-exceptions/superadmin-api-rate-limits-policy-exceptions.js';

export interface ApiRateLimitPolicyEntityRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
  readonly dailyQuota?: number;
  readonly enforceIpAllowlist?: boolean;
  readonly globalIpAllowlist?: readonly string[];
  readonly updatedAt: string;
}

export interface ApiRateLimitPolicyFilter {
  planCode?: SuperadminApiRateLimitPlanCode;
}

/**
 * Authoritative PostgreSQL repository for superadmin API rate-limit policies.
 */
@Injectable()
export class SuperadminApiRateLimitsPolicyRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminApiRateLimitsPolicyInternalException(
        'PostgreSQL DataSource is not initialized for API rate-limit policies',
      );
    }
    return this.dataSource;
  }

  /**
   * Lists non-deleted rate-limit policy records matching optional planCode filter.
   */
  async findAllAsync(filter?: ApiRateLimitPolicyFilter): Promise<ApiRateLimitPolicyEntityRecord[]> {
    const ds = this.assertReady();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: string[] = [];

    if (filter?.planCode) {
      params.push(filter.planCode);
      conditions.push(`plan_code = $${params.length}`);
    }

    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_api_rate_limits_records WHERE ${conditions.join(' AND ')} ORDER BY plan_code ASC`,
        params,
      )) as Array<{ payload: ApiRateLimitPolicyEntityRecord }>;
      return rows.map((r) => r.payload);
    } catch (error: unknown) {
      if (error instanceof SuperadminApiRateLimitsPolicyInternalException) throw error;
      throw new SuperadminApiRateLimitsPolicyInternalException('Failed to query API rate-limit policies from PostgreSQL');
    }
  }

  /**
   * Inserts or updates a rate-limit policy record in PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    record: ApiRateLimitPolicyEntityRecord,
    actor?: { actorId?: string; roleId?: string },
  ): Promise<ApiRateLimitPolicyEntityRecord> {
    const ds = this.assertReady();
    try {
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = (await exec(
          `INSERT INTO public.superadmin_api_rate_limits_records (plan_code, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (plan_code) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [record.planCode, JSON.stringify(record)],
        )) as Array<{ payload?: ApiRateLimitPolicyEntityRecord }>;
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'API_RATE_LIMIT_POLICY_UPSERT',
          eventType: 'superadmin.api_rate_limit_policy.updated',
          resourceType: 'api_rate_limit_policy',
          resourceId: record.planCode,
          newValue: {
            planCode: record.planCode,
            requestsPerMinute: record.requestsPerMinute,
            burstLimit: record.burstLimit,
            dailyQuota: record.dailyQuota,
            enforceIpAllowlist: record.enforceIpAllowlist,
          },
        });
        return rows[0]?.payload ?? record;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminApiRateLimitsPolicyInternalException) throw error;
      throw new SuperadminApiRateLimitsPolicyInternalException('Failed to persist API rate-limit policy in PostgreSQL');
    }
  }
}
