// RESPONSIBILITY: Persistence layer for api-rate-limits-policy: parameterized PostgreSQL access on superadmin_api_rate_limits_records (no runtime DDL or in-memory Map fallback).
// FLOW: SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository -> PostgreSQL (public.superadmin_api_rate_limits_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { SuperadminApiRateLimitPlanCode } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import { SuperadminApiRateLimitsPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-exceptions/superadmin-api-rate-limits-policy-exceptions.js';

export interface ApiRateLimitPolicyEntityRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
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
   * Inserts or updates a rate-limit policy record in PostgreSQL.
   */
  async saveAsync(record: ApiRateLimitPolicyEntityRecord): Promise<ApiRateLimitPolicyEntityRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_api_rate_limits_records (plan_code, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (plan_code) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [record.planCode, JSON.stringify(record)],
      )) as Array<{ payload?: ApiRateLimitPolicyEntityRecord }>;
      return rows[0]?.payload ?? record;
    } catch (error: unknown) {
      if (error instanceof SuperadminApiRateLimitsPolicyInternalException) throw error;
      throw new SuperadminApiRateLimitsPolicyInternalException('Failed to persist API rate-limit policy in PostgreSQL');
    }
  }
}
