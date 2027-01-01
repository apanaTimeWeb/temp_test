// RESPONSIBILITY: Stateless, transaction-safe core quota policy service enforcing SaaS plan limits with PostgreSQL advisory locks (zero cross-module imports, Rule 75 <= 200L).
// FLOW: Owning write repositories/services (Admin, Manager, Superadmin) -> CoreQuotaPolicyService -> PostgreSQL (libraries, superadmin_saas_subscriptions, superadmin_saas_plans, target table)

import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';

import {
  evaluateSubscriptionStanding,
  normalizeSubscriptionStatus,
} from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import type { FeatureSubscriptionStatus } from '@/core/feature-governance/core-feature-entitlement.types.js';

export type QuotaResourceKey = 'BRANCHES' | 'MEMBERS' | 'STAFF' | 'SEATS' | 'LOCKERS' | 'ADMINS';

export interface QuotaQueryExecutor {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

export interface QuotaEvaluationResult {
  readonly resource: QuotaResourceKey;
  readonly used: number;
  readonly limit: number | null;
  readonly remaining: number | null;
  readonly requestedDelta: number;
  readonly isUnlimited: boolean;
  readonly isExceeded: boolean;
  readonly overLimitBypassed: boolean;
  readonly hasActiveSubscription: boolean;
  readonly subscriptionStatus: FeatureSubscriptionStatus;
  readonly planName: string | null;
}

interface QuotaPlanRow {
  readonly library_status?: string | null;
  readonly subscription_status?: string | null;
  readonly is_expired?: boolean | null;
  readonly is_future?: boolean | null;
  readonly plan_name?: string | null;
  readonly plan_limit?: string | number | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LIMIT_COLUMN_BY_RESOURCE: Readonly<Record<QuotaResourceKey, string | null>> = {
  BRANCHES: 'p.branch_limit',
  MEMBERS: 'p.member_limit',
  STAFF: 'p.staff_limit',
  SEATS: 'p.seat_limit',
  LOCKERS: 'p.locker_limit',
  ADMINS: 'p.admin_limit',
};

const COUNT_SQL_BY_RESOURCE: Readonly<Record<QuotaResourceKey, string>> = {
  BRANCHES: "SELECT COUNT(*)::int AS total FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(COALESCE(status, 'active')) <> 'closed'",
  MEMBERS: "SELECT COUNT(*)::int AS total FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'SUSPENDED', 'PENDING')",
  STAFF: 'SELECT COUNT(*)::int AS total FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL',
  SEATS: 'SELECT COUNT(*)::int AS total FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL',
  LOCKERS: 'SELECT COUNT(*)::int AS total FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL',
  ADMINS: `SELECT COUNT(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL INNER JOIN public.users u ON u.id = rua.user_id AND u.deleted_at IS NULL WHERE rua.library_id = $1::uuid AND rua.deleted_at IS NULL AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp()) AND LOWER(r.name) = 'admin'`,
};

function parseNullableLimit(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : null;
}

function unwrapRows<T>(raw: unknown): T[] {
  if (Array.isArray(raw) && Array.isArray(raw[0])) return raw[0] as T[];
  return Array.isArray(raw) ? (raw as T[]) : [];
}

@Injectable()
export class CoreQuotaPolicyService {
  private assertInputs(libraryId: string, delta: number): string {
    const normalized = libraryId?.trim().toLowerCase() ?? '';
    if (!UUID_RE.test(normalized)) {
      throw new ForbiddenException({
        errorCode: 'QUOTA.CONTEXT.MISSING',
        messageKey: 'quota.context.missing',
        message: 'Verified library UUID is required for quota checks.',
      });
    }
    if (!Number.isInteger(delta) || delta <= 0) {
      throw new BadRequestException({
        errorCode: 'QUOTA.POLICY.INVALID_DELTA',
        messageKey: 'quota.policy.invalid_delta',
        message: 'Quota delta must be a positive integer.',
      });
    }
    return normalized;
  }

  private async loadPlanAndStanding(
    executor: QuotaQueryExecutor,
    libraryId: string,
    resource: QuotaResourceKey,
  ): Promise<QuotaPlanRow | null> {
    const limitCol = LIMIT_COLUMN_BY_RESOURCE[resource] ?? 'NULL::int';
    const rows = unwrapRows<QuotaPlanRow>(
      await executor.query(
        `SELECT l.status AS library_status,
                sub.status AS subscription_status,
                (sub.expires_at IS NOT NULL AND sub.expires_at <= NOW()) AS is_expired,
                (sub.starts_at IS NOT NULL AND sub.starts_at > NOW()) AS is_future,
                p.name AS plan_name,
                ${limitCol} AS plan_limit
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id, s.status, s.starts_at, s.expires_at
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL
             AND s.status IN ('DRAFT', 'TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED')
           ORDER BY
             CASE WHEN s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
                   AND (s.starts_at IS NULL OR s.starts_at <= NOW()) THEN 0
                  WHEN s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED') THEN 1
                  ELSE 2 END ASC,
             s.updated_at DESC,
             s.id DESC
           LIMIT 1
         ) sub ON TRUE
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.id = $1::uuid AND l.deleted_at IS NULL
         LIMIT 1`,
        [libraryId],
      ),
    );
    return rows[0] ?? null;
  }

  private async countLiveResources(
    executor: QuotaQueryExecutor,
    libraryId: string,
    resource: QuotaResourceKey,
  ): Promise<number> {
    const rows = unwrapRows<{ total?: string | number }>(
      await executor.query(COUNT_SQL_BY_RESOURCE[resource], [libraryId]),
    );
    const total = Number(rows[0]?.total ?? 0);
    return Number.isFinite(total) && total > 0 ? Math.trunc(total) : 0;
  }

  /**
   * Acquires a transaction-scoped advisory lock per (libraryId, resource) and checks
   * subscription standing + live row count against superadmin_saas_plans limits.
   * Pass `enforceBlock: false` ONLY for Superadmin owner operations (returns audit metadata).
   */
  async assertCanCreate(input: {
    readonly executor: QuotaQueryExecutor;
    readonly libraryId: string;
    readonly resource: QuotaResourceKey;
    readonly delta?: number;
    readonly enforceBlock?: boolean;
  }): Promise<QuotaEvaluationResult> {
    const delta = input.delta ?? 1;
    const enforceBlock = input.enforceBlock ?? true;
    const libraryId = this.assertInputs(input.libraryId, delta);

    if (enforceBlock) {
      await input.executor.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `lib_quota:${libraryId}:${input.resource}`,
      ]);
    }

    const planRow = await this.loadPlanAndStanding(input.executor, libraryId, input.resource);
    const used = await this.countLiveResources(input.executor, libraryId, input.resource);

    const subscriptionStatus = normalizeSubscriptionStatus(planRow?.subscription_status);
    const libStatus = String(planRow?.library_status ?? '').trim().toUpperCase();
    const rawStanding = evaluateSubscriptionStanding(
      subscriptionStatus,
      Boolean(planRow?.is_expired),
      libStatus !== '' && libStatus !== 'ACTIVE' && libStatus !== 'TRIAL',
    );
    const isFutureSubscription = Boolean(planRow?.is_future) && rawStanding !== 'SUSPENDED' && rawStanding !== 'EXPIRED';
    const standing = isFutureSubscription ? 'RESTRICTED_STARTER' : rawStanding;
    const hasActiveSubscription = Boolean(planRow?.subscription_status && !planRow.is_future && standing !== 'RESTRICTED_STARTER');
    const limit = isFutureSubscription ? null : parseNullableLimit(planRow?.plan_limit);
    const isUnlimited = hasActiveSubscription && limit === null;
    const remaining = limit === null ? null : Math.max(0, limit - used);
    const isExceeded = limit !== null && used + delta > limit;

    if (enforceBlock && (standing === 'SUSPENDED' || standing === 'EXPIRED')) {
      const isSuspended = standing === 'SUSPENDED';
      throw new ForbiddenException({
        errorCode: isSuspended ? 'QUOTA.SUBSCRIPTION.SUSPENDED' : 'QUOTA.SUBSCRIPTION.EXPIRED',
        messageKey: isSuspended ? 'quota.subscription.suspended' : 'quota.subscription.expired',
        message: isSuspended
          ? 'Cannot add new records while your subscription is suspended. Please contact support to reactivate.'
          : 'Cannot add new records because your subscription has expired. Please renew your plan.',
        details: { resource: input.resource, subscriptionStatus },
      });
    }

    if (enforceBlock && standing === 'RESTRICTED_STARTER') {
      throw new ForbiddenException({
        errorCode: 'QUOTA.SUBSCRIPTION.REQUIRED',
        messageKey: 'quota.subscription.required',
        message: 'An active or trial subscription is required before adding new records.',
        details: { resource: input.resource, subscriptionStatus },
      });
    }

    if (enforceBlock && isExceeded) {
      throw new ForbiddenException({
        errorCode: 'QUOTA.LIMIT.EXCEEDED',
        messageKey: 'quota.limit.exceeded',
        message: `${input.resource} limit reached (${used}/${limit}). Upgrade your plan to add ${delta > 1 ? `${delta} more records` : 'more'}.`,
        details: {
          resource: input.resource,
          used,
          limit,
          remaining,
          requestedDelta: delta,
          planName: planRow?.plan_name ?? null,
        },
      });
    }

    return Object.freeze({
      resource: input.resource,
      used,
      limit,
      remaining,
      requestedDelta: delta,
      isUnlimited,
      isExceeded,
      overLimitBypassed: !enforceBlock && isExceeded,
      hasActiveSubscription,
      subscriptionStatus,
      planName: planRow?.plan_name ?? null,
    });
  }
}
