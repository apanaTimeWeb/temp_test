// RESPONSIBILITY: Persistence layer for api-rate-limits-policy (api rate limits policy): parameterized data access on superadmin_api_rate_limits_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository -> PostgreSQL (superadmin_api_rate_limits_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface ApiRateLimitPolicyEntityRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
  readonly updatedAt: string;
}

/**
 * superadmin-api-rate-limits-policy.repository implementation.
 */
@Injectable()
export class SuperadminApiRateLimitsPolicyRepository {
  private readonly policies = new Map<string, ApiRateLimitPolicyEntityRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_api_rate_limits_records (
        plan_code TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_api_rate_limits_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAll operation.
   * @returns Operation result.
   */
  findAll(): ApiRateLimitPolicyEntityRecord[] {
    return Array.from(this.policies.values());
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<ApiRateLimitPolicyEntityRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_api_rate_limits_records WHERE deleted_at IS NULL ORDER BY plan_code ASC`,
      )) as Array<{ payload: ApiRateLimitPolicyEntityRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    return Array.from(this.policies.values());
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: ApiRateLimitPolicyEntityRecord): ApiRateLimitPolicyEntityRecord {
    this.policies.set(record.planCode, record);
    return record;
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: ApiRateLimitPolicyEntityRecord): Promise<ApiRateLimitPolicyEntityRecord> {
    this.policies.set(record.planCode, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_api_rate_limits_records (plan_code, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (plan_code) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.planCode, JSON.stringify(record)],
      );
    }
    return record;
  }
}
