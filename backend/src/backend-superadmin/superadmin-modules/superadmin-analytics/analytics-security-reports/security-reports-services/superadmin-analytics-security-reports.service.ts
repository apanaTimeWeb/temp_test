// FLOW: Controller -> Service -> PostgreSQL
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-security-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN');
    let blockedAttempts24h = 0;
    let mfaAdoptionPercent = 0;
    if (this.dataSource?.isInitialized) {
      try {
        const [attempts] = (await this.dataSource.query(
          `SELECT count(*)::int AS cnt FROM public.user_login_attempts
           WHERE UPPER(status) = 'FAILED' AND created_at >= NOW() - INTERVAL '24 hours'`,
        )) as Array<{ cnt?: number }>;
        blockedAttempts24h = Number(attempts?.cnt ?? 0);

        const [mfa] = (await this.dataSource.query(
          `SELECT (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE') AS mfa_users,
                  (SELECT count(*)::int FROM public.users WHERE deleted_at IS NULL) AS total_users`,
        )) as Array<{ mfa_users?: number; total_users?: number }>;
        const totalUsers = Number(mfa?.total_users ?? 0);
        const mfaUsers = Number(mfa?.mfa_users ?? 0);
        mfaAdoptionPercent = totalUsers > 0 ? Number(((mfaUsers / totalUsers) * 100).toFixed(1)) : 0;
      } catch {
        // Safe zero metrics
      }
    }
    return { blockedAttempts24h, mfaAdoptionPercent, generatedAt: new Date().toISOString() };
  }
}
