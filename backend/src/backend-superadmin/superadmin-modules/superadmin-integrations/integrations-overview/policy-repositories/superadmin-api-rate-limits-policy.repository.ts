// RESPONSIBILITY: Persistence layer for api-rate-limits-policy: parameterized PostgreSQL access on superadmin_api_rate_limits_records (no runtime DDL or in-memory Map fallback).
// FLOW: SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRepository -> PostgreSQL (public.superadmin_api_rate_limits_records)

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  appendIntegrationsAuditAndOutbox,
  extractPgCode,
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

const RATE_LIMIT_SELECT_COLUMNS =
  'plan_code, requests_per_minute, burst_limit, daily_quota, enforce_ip_allowlist, global_ip_allowlist, updated_at';

interface ApiRateLimitPolicyRow {
  readonly plan_code: string;
  readonly requests_per_minute: number;
  readonly burst_limit: number;
  readonly daily_quota: number | null;
  readonly enforce_ip_allowlist: boolean;
  readonly global_ip_allowlist: readonly string[] | string | null;
  readonly updated_at: Date | string;
}

function mapRateLimitRow(row: ApiRateLimitPolicyRow): ApiRateLimitPolicyEntityRecord {
  const allowlist =
    row.global_ip_allowlist == null
      ? undefined
      : typeof row.global_ip_allowlist === 'string'
        ? (JSON.parse(row.global_ip_allowlist) as readonly string[])
        : Array.isArray(row.global_ip_allowlist)
          ? row.global_ip_allowlist
          : undefined;
  return {
    planCode: row.plan_code,
    requestsPerMinute: Number(row.requests_per_minute ?? 60),
    burstLimit: Number(row.burst_limit ?? 100),
    ...(row.daily_quota != null ? { dailyQuota: Number(row.daily_quota) } : {}),
    enforceIpAllowlist: Boolean(row.enforce_ip_allowlist),
    ...(allowlist !== undefined ? { globalIpAllowlist: allowlist } : {}),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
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
        `SELECT ${RATE_LIMIT_SELECT_COLUMNS} FROM public.superadmin_api_rate_limits_records WHERE ${conditions.join(' AND ')} ORDER BY plan_code ASC`,
        params,
      )) as ApiRateLimitPolicyRow[];
      return rows.map((r) => mapRateLimitRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminApiRateLimitsPolicyInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'API_RATE_LIMITS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'API_RATE_LIMITS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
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
        const rows = extractReturningRows<ApiRateLimitPolicyRow>(await exec(
          `INSERT INTO public.superadmin_api_rate_limits_records (
             plan_code, requests_per_minute, burst_limit, daily_quota,
             enforce_ip_allowlist, global_ip_allowlist, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
           ON CONFLICT (plan_code) DO UPDATE SET
             requests_per_minute = EXCLUDED.requests_per_minute,
             burst_limit = EXCLUDED.burst_limit,
             daily_quota = EXCLUDED.daily_quota,
             enforce_ip_allowlist = EXCLUDED.enforce_ip_allowlist,
             global_ip_allowlist = EXCLUDED.global_ip_allowlist,
             updated_at = NOW()
           WHERE public.superadmin_api_rate_limits_records.deleted_at IS NULL
           RETURNING ${RATE_LIMIT_SELECT_COLUMNS}`,
          [
            record.planCode,
            Number(record.requestsPerMinute),
            Number(record.burstLimit),
            record.dailyQuota ?? null,
            Boolean(record.enforceIpAllowlist),
            JSON.stringify(record.globalIpAllowlist ?? []),
          ],
        ));
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'API_RATE_LIMIT_POLICY_UPSERT',
          eventType: 'API_RATE_LIMIT.POLICY.UPDATED',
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
        return rows[0] ? mapRateLimitRow(rows[0]) : record;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminApiRateLimitsPolicyInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'API_RATE_LIMITS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'API_RATE_LIMITS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminApiRateLimitsPolicyInternalException('Failed to persist API rate-limit policy in PostgreSQL');
    }
  }
}
