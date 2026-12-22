// RESPONSIBILITY: PostgreSQL read repository for security posture metrics and filter option lookups (Rule 7, Rule 29, Rule 89).
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository -> PostgreSQL (user_login_attempts, user_mfa_enrollments, users, libraries, branches, superadmin_saas_plans)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';

import type { DataSource } from 'typeorm';

import type {
  SecurityPostureFilter,
  SecurityPostureMetrics,
  SecurityReportFilterOptions,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

interface AttemptsCountRow {
  readonly cnt?: number | string | null;
}

interface MfaStatsRow {
  readonly mfa_users?: number | string | null;
  readonly total_users?: number | string | null;
}

interface IdNameRow {
  readonly id: string;
  readonly name: string;
}

/**
 * Parameterized PostgreSQL read repository for security posture metrics and filter lookups.
 * Intent: Query failed login attempts (using authoritative `occurred_at`), active MFA counts, and soft-delete-safe filter options.
 * Edge Cases: Propagates DB errors via SuperadminAnalyticsSecurityReportsInternalException without exposing driver messages.
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Never returns ORM entities outside the repository layer (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.DB_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Queries failed login attempts (24h default or custom window on `occurred_at`) and active MFA enrollment counts.
   * @param filter - Optional ISO-8601 startDate and endDate bounds.
   * @returns Promise resolving to blockedAttempts24h, mfaUsers, and totalUsers.
   */
  async getSecurityPostureMetrics(filter: SecurityPostureFilter = {}): Promise<SecurityPostureMetrics> {
    const ds = this.assertReady();

    try {
      const [attempts] = (await ds.query(
        `SELECT count(*)::int AS cnt
         FROM public.user_login_attempts
         WHERE UPPER(status) = 'FAILED'
           AND (($1::timestamptz IS NULL AND $2::timestamptz IS NULL AND occurred_at >= NOW() - INTERVAL '24 hours')
                OR (($1::timestamptz IS NULL OR occurred_at >= $1::timestamptz)
                    AND ($2::timestamptz IS NULL OR occurred_at <= $2::timestamptz)
                    AND ($1::timestamptz IS NOT NULL OR $2::timestamptz IS NOT NULL)))`,
        [filter.startDate ?? null, filter.endDate ?? null],
      )) as AttemptsCountRow[];

      const [mfa] = (await ds.query(
        `SELECT
           (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE' AND deleted_at IS NULL) AS mfa_users,
           (SELECT count(*)::int FROM public.users WHERE deleted_at IS NULL) AS total_users`,
      )) as MfaStatsRow[];

      return {
        blockedAttempts24h: Number(attempts?.cnt ?? 0),
        mfaUsers: Number(mfa?.mfa_users ?? 0),
        totalUsers: Number(mfa?.total_users ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
  }

  /**
   * @description Loads bounded filter dropdown options from active (non-deleted) master tables.
   * @returns Promise resolving to SecurityReportFilterOptions.
   */
  async getFilterOptions(): Promise<SecurityReportFilterOptions> {
    const ds = this.assertReady();
    const maxOpts = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.FILTER_MAX_OPTIONS;
    const maxPlans = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.PLAN_FILTER_MAX_OPTIONS;

    try {
      const [libRows, branchOptRows, adminRows, planRows] = await Promise.all([
        ds.query(
          `SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<IdNameRow[]>,
        ds.query(
          `SELECT id::text AS id, name FROM public.branches WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<IdNameRow[]>,
        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(display_name), ''), username, email) AS id,
                  COALESCE(NULLIF(BTRIM(display_name), ''), username, email) AS name
           FROM public.users
           WHERE deleted_at IS NULL
           ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<IdNameRow[]>,
        ds.query(
          `SELECT name AS id, name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxPlans],
        ) as Promise<IdNameRow[]>,
      ]);

      return {
        libraries: libRows.map((l) => ({ id: l.id, name: l.name })),
        branches: branchOptRows.map((b) => ({ id: b.id, name: b.name })),
        plans: planRows.map((p) => p.name),
        statuses: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES],
        paymentStatuses: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PAYMENT_STATUSES],
        admins: adminRows.map((a) => ({ id: a.id, name: a.name })),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
  }
}
