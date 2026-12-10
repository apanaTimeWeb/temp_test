// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin security analytics reports.
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository -> PostgreSQL (user_login_attempts, user_mfa_enrollments, users)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminAnalyticsSecurityReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Queries 24h failed login attempts and MFA enrollment counts.
   * @returns Object containing blockedAttempts24h, mfaUsers, and totalUsers.
   */
  async getSecurityPostureMetrics(): Promise<{ blockedAttempts24h: number; mfaUsers: number; totalUsers: number }> {
    if (!this.dataSource?.isInitialized) return { blockedAttempts24h: 0, mfaUsers: 0, totalUsers: 0 };
    try {
      const [attempts] = (await this.dataSource.query(
        `SELECT count(*)::int AS cnt FROM public.user_login_attempts
         WHERE UPPER(status) = 'FAILED' AND created_at >= NOW() - INTERVAL '24 hours'`,
      )) as Array<{ cnt?: number }>;
      const [mfa] = (await this.dataSource.query(
        `SELECT (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE') AS mfa_users,
                (SELECT count(*)::int FROM public.users WHERE deleted_at IS NULL) AS total_users`,
      )) as Array<{ mfa_users?: number; total_users?: number }>;
      return {
        blockedAttempts24h: Number(attempts?.cnt ?? 0),
        mfaUsers: Number(mfa?.mfa_users ?? 0),
        totalUsers: Number(mfa?.total_users ?? 0),
      };
    } catch {
      return { blockedAttempts24h: 0, mfaUsers: 0, totalUsers: 0 };
    }
  }
}
