// RESPONSIBILITY: Fail-closed PostgreSQL read repository for security-overview posture aggregation.
// FLOW: SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSecurityOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';

export interface SecurityOverviewPosture {
  readonly securityScore: number;
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly mfaEnforcedRoles: readonly string[];
  readonly generatedAt: string;
}

export interface SecurityOverviewSeedData {
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly enforcedForSuperadmin: boolean;
  readonly enforcedForLibraryAdmin: boolean;
}

@Injectable()
export class SuperadminSecurityOverviewReadRepository {
  private seededData: SecurityOverviewSeedData | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityOverviewInternalException(
      'SECURITY.OVERVIEW.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security overview.',
    );
  }

  /**
   * @description Seeds security overview counters strictly for offline unit test harnesses.
   */
  seed(data: SecurityOverviewSeedData): void {
    this.seededData = { ...data };
    this.seeded = true;
  }

  private computePosture(data: SecurityOverviewSeedData): SecurityOverviewPosture {
    const mfaEnforcedRoles: string[] = [];
    if (data.enforcedForSuperadmin) mfaEnforcedRoles.push(UserRole.SUPERADMIN);
    if (data.enforcedForLibraryAdmin) mfaEnforcedRoles.push(UserRole.ADMIN);

    let score = 100;
    score -= Math.min(40, Math.max(0, data.activeThreatsCount) * 10);
    if (!data.enforcedForSuperadmin) score -= 15;
    if (!data.enforcedForLibraryAdmin) score -= 5;

    return {
      securityScore: Math.max(0, Math.min(100, score)),
      activeSessionsCount: data.activeSessionsCount,
      blockedIpsCount: data.blockedIpsCount,
      activeThreatsCount: data.activeThreatsCount,
      mfaEnforcedRoles,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * @description Aggregates security posture metrics from PostgreSQL security tables.
   */
  async getPostureAsync(): Promise<SecurityOverviewPosture> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const [sessionRows, ipRows, threatRows, mfaRows] = await Promise.all([
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_active_sessions_records
             WHERE deleted_at IS NULL AND COALESCE(payload->>'status', 'ACTIVE') = 'ACTIVE'`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_ip_firewall_records
             WHERE deleted_at IS NULL AND payload->>'action' = 'BLOCK'`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_threats_records
             WHERE deleted_at IS NULL AND COALESCE(payload->>'status', 'OPEN') IN ('OPEN', 'ACTIVE', 'DETECTED')`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT payload FROM public.superadmin_security_mfa_policy_records
             WHERE policy_key = 'default' AND deleted_at IS NULL LIMIT 1`,
          ) as Promise<
            Array<{ payload?: { enforcedForSuperadmin?: boolean; enforcedForLibraryAdmin?: boolean } }>
          >,
        ]);

        const mfaPayload = mfaRows[0]?.payload;
        return this.computePosture({
          activeSessionsCount: Number(sessionRows[0]?.cnt ?? 0),
          blockedIpsCount: Number(ipRows[0]?.cnt ?? 0),
          activeThreatsCount: Number(threatRows[0]?.cnt ?? 0),
          enforcedForSuperadmin: Boolean(mfaPayload?.enforcedForSuperadmin),
          enforcedForLibraryAdmin: Boolean(mfaPayload?.enforcedForLibraryAdmin),
        });
      } catch (err) {
        if (err instanceof SuperadminSecurityOverviewInternalException) throw err;
        throw new SuperadminSecurityOverviewInternalException(
          'SECURITY.OVERVIEW.QUERY_FAILED',
          'Failed to aggregate security overview posture from PostgreSQL.',
        );
      }
    }

    return this.computePosture(
      this.seededData ?? {
        activeSessionsCount: 0,
        blockedIpsCount: 0,
        activeThreatsCount: 0,
        enforcedForSuperadmin: false,
        enforcedForLibraryAdmin: false,
      },
    );
  }
}
