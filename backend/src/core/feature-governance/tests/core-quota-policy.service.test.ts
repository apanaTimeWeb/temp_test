// RESPONSIBILITY: Unit tests for CoreQuotaPolicyService covering advisory locks, NULL=unlimited, 0=strict, grandfathered overruns, bulk delta, suspended/expired blocking, and Superadmin owner bypass.
import assert from 'node:assert/strict';
import test from 'node:test';

import { BadRequestException, ForbiddenException } from '@nestjs/common';

import { CoreQuotaPolicyService, type QuotaQueryExecutor } from '@/core/feature-governance/core-quota-policy.service.js';

const LIB_A = '00000000-0000-4000-8000-0000000000a1';

function makeExecutor(opts: {
  used: number;
  limit: number | null;
  subscriptionStatus?: string | null;
  isExpired?: boolean;
  isFuture?: boolean;
  libraryStatus?: string;
  planName?: string | null;
  calls?: Array<{ sql: string; params?: unknown[] }>;
}): QuotaQueryExecutor {
  return {
    async query(sql: string, params?: unknown[]) {
      opts.calls?.push({ sql, params });
      if (sql.includes('pg_advisory_xact_lock')) return [];
      if (sql.includes('FROM public.libraries')) {
        return [{
          library_status: opts.libraryStatus ?? 'ACTIVE',
          subscription_status: opts.subscriptionStatus === undefined ? 'ACTIVE' : opts.subscriptionStatus,
          is_expired: opts.isExpired ?? false,
          is_future: opts.isFuture ?? false,
          plan_name: opts.planName === undefined ? 'Starter Plan' : opts.planName,
          plan_limit: opts.limit,
        }];
      }
      if (sql.includes('COUNT(*)')) return [{ total: opts.used }];
      return [];
    },
  };
}

test('CoreQuotaPolicyService acquires advisory lock and permits create strictly within limit', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const svc = new CoreQuotaPolicyService();
  const res = await svc.assertCanCreate({
    executor: makeExecutor({ used: 2, limit: 3, calls }),
    libraryId: LIB_A,
    resource: 'STAFF',
    delta: 1,
  });
  assert.equal(res.used, 2);
  assert.equal(res.limit, 3);
  assert.equal(res.remaining, 1);
  assert.equal(res.isExceeded, false);
  assert.ok(calls.some((c) => c.sql.includes('pg_advisory_xact_lock') && c.params?.[0] === `lib_quota:${LIB_A}:STAFF`));
});

test('CoreQuotaPolicyService blocks at exact limit, grandfathered overrun (4/3), limit=0, and bulk delta overrun', async () => {
  const svc = new CoreQuotaPolicyService();
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 3, limit: 3 }), libraryId: LIB_A, resource: 'STAFF' }),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { errorCode: string; details: { used: number; limit: number; remaining: number } };
      assert.equal(body.errorCode, 'QUOTA.LIMIT.EXCEEDED');
      assert.equal(body.details.used, 3);
      assert.equal(body.details.limit, 3);
      assert.equal(body.details.remaining, 0);
      return true;
    },
  );
  // Live E2E Central Library case: 4 existing staff vs limit 3 -> 5th blocked, remaining = 0
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 4, limit: 3 }), libraryId: LIB_A, resource: 'STAFF' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  // limit = 0 means strictly zero allowed
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 0, limit: 0 }), libraryId: LIB_A, resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  // bulk delta = 5 with only 2 remaining -> blocked atomically
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 198, limit: 200 }), libraryId: LIB_A, resource: 'MEMBERS', delta: 5 }),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { details: { remaining: number; requestedDelta: number } };
      assert.equal(body.details.remaining, 2);
      assert.equal(body.details.requestedDelta, 5);
      return true;
    },
  );
});

test('CoreQuotaPolicyService treats NULL limit on ACTIVE plan as Unlimited and fails closed on missing/DRAFT subscription', async () => {
  const svc = new CoreQuotaPolicyService();
  const unlimited = await svc.assertCanCreate({
    executor: makeExecutor({ used: 999, limit: null }),
    libraryId: LIB_A,
    resource: 'MEMBERS',
  });
  assert.equal(unlimited.isUnlimited, true);
  assert.equal(unlimited.isExceeded, false);

  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 5, limit: null, subscriptionStatus: null, planName: null }), libraryId: LIB_A, resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.SUBSCRIPTION.REQUIRED',
  );
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 0, limit: null, subscriptionStatus: 'DRAFT', planName: null }), libraryId: LIB_A, resource: 'BRANCHES' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.SUBSCRIPTION.REQUIRED',
  );

  const noSubBypass = await svc.assertCanCreate({
    executor: makeExecutor({ used: 5, limit: null, subscriptionStatus: null, planName: null }),
    libraryId: LIB_A,
    resource: 'MEMBERS',
    enforceBlock: false,
  });
  assert.equal(noSubBypass.hasActiveSubscription, false);
  assert.equal(noSubBypass.subscriptionStatus, 'NONE');
  assert.equal(noSubBypass.isUnlimited, false);
});

test('CoreQuotaPolicyService blocks SUSPENDED/EXPIRED/library-suspended for customers but lets Superadmin owner bypass with audit flag', async () => {
  const svc = new CoreQuotaPolicyService();
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 1, limit: 100, subscriptionStatus: 'SUSPENDED' }), libraryId: LIB_A, resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.SUBSCRIPTION.SUSPENDED',
  );
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 1, limit: 100, subscriptionStatus: 'ACTIVE', isExpired: true }), libraryId: LIB_A, resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.SUBSCRIPTION.EXPIRED',
  );
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 1, limit: 100, subscriptionStatus: 'ACTIVE', libraryStatus: 'SUSPENDED' }), libraryId: LIB_A, resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.SUBSCRIPTION.SUSPENDED',
  );

  const ownerBypass = await svc.assertCanCreate({
    executor: makeExecutor({ used: 5, limit: 3, subscriptionStatus: 'ACTIVE' }),
    libraryId: LIB_A,
    resource: 'STAFF',
    enforceBlock: false,
  });
  assert.equal(ownerBypass.overLimitBypassed, true);
  assert.equal(ownerBypass.isExceeded, true);
  assert.equal(ownerBypass.used, 5);
  assert.equal(ownerBypass.limit, 3);
});

test('CoreQuotaPolicyService validates libraryId UUID and positive integer delta', async () => {
  const svc = new CoreQuotaPolicyService();
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 0, limit: 10 }), libraryId: 'bad-id', resource: 'MEMBERS' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.CONTEXT.MISSING',
  );
  await assert.rejects(
    () => svc.assertCanCreate({ executor: makeExecutor({ used: 0, limit: 10 }), libraryId: LIB_A, resource: 'MEMBERS', delta: 0 }),
    (err: unknown) => err instanceof BadRequestException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.POLICY.INVALID_DELTA',
  );
});
