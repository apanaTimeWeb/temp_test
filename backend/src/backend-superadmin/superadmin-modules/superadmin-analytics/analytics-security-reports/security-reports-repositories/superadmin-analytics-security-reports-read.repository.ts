// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin security analytics reports.
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository -> PostgreSQL (user_login_attempts, user_mfa_enrollments, users)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';

import type { DataSource } from 'typeorm';

export interface SecurityPostureFilter {
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface SecurityPostureMetrics {
  readonly blockedAttempts24h: number;
  readonly mfaUsers: number;
  readonly totalUsers: number;
}

interface AttemptsCountRow {
  readonly cnt?: number;
}

interface MfaStatsRow {
  readonly mfa_users?: number;
  readonly total_users?: number;
}

/**
 * Parameterized PostgreSQL read repository for superadmin security posture analytics.
 * Intent: Query failed login attempts and active non-deleted MFA enrollments vs active users.
 * Edge Cases: Propagates DB errors via SuperadminAnalyticsSecurityReportsInternalException; enforces `deleted_at IS NULL` on `user_mfa_enrollments` and `users`.
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Never returns ORM entities outside the repository layer (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Queries failed login attempts (24h default or custom window) and active MFA enrollment counts.
   * @param filter - Optional ISO-8601 startDate and endDate bounds.
   * @returns Promise resolving to blockedAttempts24h, mfaUsers, and totalUsers.
   * @throws SuperadminAnalyticsSecurityReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getSecurityPostureMetrics(filter: SecurityPostureFilter = {}): Promise<SecurityPostureMetrics> {
    if (!this.dataSource) {
      return { blockedAttempts24h: 0, mfaUsers: 0, totalUsers: 0 };
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for security analytics.',
      );
    }

    try {
      const [attempts] = (await this.dataSource.query(
        `SELECT count(*)::int AS cnt
         FROM public.user_login_attempts
         WHERE UPPER(status) = 'FAILED'
           AND (($1::timestamptz IS NULL AND $2::timestamptz IS NULL AND created_at >= NOW() - INTERVAL '24 hours')
                OR (($1::timestamptz IS NULL OR created_at >= $1::timestamptz)
                    AND ($2::timestamptz IS NULL OR created_at <= $2::timestamptz)
                    AND ($1::timestamptz IS NOT NULL OR $2::timestamptz IS NOT NULL)))`,
        [filter.startDate ?? null, filter.endDate ?? null],
      )) as AttemptsCountRow[];

      const [mfa] = (await this.dataSource.query(
        `SELECT (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE' AND deleted_at IS NULL) AS mfa_users,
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
        'Failed to aggregate security posture metrics from PostgreSQL.',
      );
    }
  }
}
