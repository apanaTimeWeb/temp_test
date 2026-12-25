// RESPONSIBILITY: Behavioral unit tests for @RequireFeature decorator and CoreFeatureEntitlementGuard (fail-closed, CORE bypass, LOCKED vs DISABLED 403).
import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

const LIB_A = '00000000-0000-4000-8000-0000000000a1';
const BRANCH_A1 = '00000000-0000-4000-8000-0000000000b1';

@RequireFeature('admin:lockers-matrix')
class LockersControllerStub {
  list() {
    return [];
  }
}

@RequireFeature('admin:dashboard-overview')
class CoreDashboardControllerStub {
  get() {
    return {};
  }
}

@RequireFeature('admin:settings-support')
class BillingRecoverySupportStub {
  list() {
    return [];
  }
}

class UnannotatedControllerStub {
  ping() {
    return 'ok';
  }
}

function makeContext(cls: new () => object, methodName: string, tenantContext?: Record<string, unknown>): ExecutionContext {
  const proto = cls.prototype as Record<string, (...args: unknown[]) => unknown>;
  const handler = proto[methodName]!;
  return {
    getClass: () => cls,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => ({ tenantContext }),
    }),
  } as unknown as ExecutionContext;
}

function makeFakeDs(
  tier: string,
  overrides: Array<Record<string, unknown>> = [],
  states: Array<Record<string, unknown>> = [],
  opts: { subscriptionStatus?: string; isExpired?: boolean; libraryStatus?: string } = {},
) {
  return {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      if (sql.includes('superadmin_features_overview_records')) return states;
      if (sql.includes('superadmin_features_tenant_overrides_records')) {
        return overrides.filter((o) => o.tenant_id === String(params[0]));
      }
      if (sql.includes('FROM public.libraries')) {
        return [{
          plan_tier: tier,
          subscription_status: opts.subscriptionStatus ?? 'ACTIVE',
          is_expired: opts.isExpired ?? false,
          is_future: false,
          library_status: opts.libraryStatus ?? 'ACTIVE',
        }];
      }
      return [];
    },
  } as unknown as DataSource;
}

test('RequireFeature fails fast on unregistered module IDs', () => {
  assert.throws(() => RequireFeature('admin:does-not-exist'), /UNKNOWN_MODULE/);
});

test('CoreFeatureEntitlementGuard allows unannotated and billing-recovery controllers even without entitlement service', async () => {
  const guard = new CoreFeatureEntitlementGuard(undefined, undefined);
  assert.equal(await guard.canActivate(makeContext(UnannotatedControllerStub, 'ping')), true);
  assert.equal(await guard.canActivate(makeContext(BillingRecoverySupportStub, 'list')), true);
});

test('CoreFeatureEntitlementGuard blocks operational isCore controllers when SUSPENDED or service missing', async () => {
  const guardNoService = new CoreFeatureEntitlementGuard(undefined, undefined);
  await assert.rejects(
    () => guardNoService.canActivate(makeContext(CoreDashboardControllerStub, 'get', { libraryId: LIB_A })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'FEATURE.ENTITLEMENT.UNAVAILABLE');
      return true;
    },
  );

  const suspendedService = new CoreFeatureEntitlementService(
    makeFakeDs('ENTERPRISE', [], [], { subscriptionStatus: 'SUSPENDED' }),
    new InMemoryAuthCacheAdapter(),
  );
  const suspendedGuard = new CoreFeatureEntitlementGuard(undefined, suspendedService);
  assert.equal(await suspendedGuard.canActivate(makeContext(BillingRecoverySupportStub, 'list', { libraryId: LIB_A })), true);
  await assert.rejects(
    () => suspendedGuard.canActivate(makeContext(CoreDashboardControllerStub, 'get', { libraryId: LIB_A })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { errorCode: string; messageKey: string; details: { reason: string; subscriptionStatus: string } };
      assert.equal(body.errorCode, 'FEATURE.MODULE.LOCKED');
      assert.equal(body.messageKey, 'feature.subscription.suspended');
      assert.equal(body.details.reason, 'SUBSCRIPTION_SUSPENDED');
      assert.equal(body.details.subscriptionStatus, 'SUSPENDED');
      return true;
    },
  );
});

test('CoreFeatureEntitlementGuard fails closed when tenantContext or service is missing for non-core modules', async () => {
  const guardNoService = new CoreFeatureEntitlementGuard(undefined, undefined);
  await assert.rejects(
    () => guardNoService.canActivate(makeContext(LockersControllerStub, 'list', { libraryId: LIB_A })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'FEATURE.ENTITLEMENT.UNAVAILABLE');
      return true;
    },
  );

  const service = new CoreFeatureEntitlementService(makeFakeDs('ENTERPRISE'), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);
  await assert.rejects(
    () => guard.canActivate(makeContext(LockersControllerStub, 'list', undefined)),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'FEATURE.CONTEXT.MISSING');
      return true;
    },
  );
});

test('CoreFeatureEntitlementGuard returns 403 FEATURE.MODULE.LOCKED for plan-locked and FEATURE.MODULE.DISABLED for Force_Disabled', async () => {
  const lockedService = new CoreFeatureEntitlementService(makeFakeDs('STARTER'), new InMemoryAuthCacheAdapter());
  const lockedGuard = new CoreFeatureEntitlementGuard(undefined, lockedService);
  await assert.rejects(
    () => lockedGuard.canActivate(makeContext(LockersControllerStub, 'list', { libraryId: LIB_A, branchId: BRANCH_A1 })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { errorCode: string; details: { visibility: string; upgradeAvailable: boolean } };
      assert.equal(body.errorCode, 'FEATURE.MODULE.LOCKED');
      assert.equal(body.details.visibility, 'LOCKED');
      assert.equal(body.details.upgradeAvailable, true);
      return true;
    },
  );

  const disabledService = new CoreFeatureEntitlementService(
    makeFakeDs('ENTERPRISE', [
      {
        id: 'ov-disable',
        tenant_id: LIB_A,
        branch_id: BRANCH_A1,
        portal_scope: 'ADMIN',
        module_id: 'admin:lockers-matrix',
        override_status: 'Force_Disabled',
        expires_at: null,
        updated_at: '2026-12-22T01:00:00.000Z',
      },
    ]),
    new InMemoryAuthCacheAdapter(),
  );
  const disabledGuard = new CoreFeatureEntitlementGuard(undefined, disabledService);
  await assert.rejects(
    () => disabledGuard.canActivate(makeContext(LockersControllerStub, 'list', { libraryId: LIB_A, branchId: BRANCH_A1 })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { errorCode: string; details: { visibility: string; upgradeAvailable: boolean } };
      assert.equal(body.errorCode, 'FEATURE.MODULE.DISABLED');
      assert.equal(body.details.visibility, 'HIDDEN');
      assert.equal(body.details.upgradeAvailable, false);
      return true;
    },
  );

  const allowedService = new CoreFeatureEntitlementService(makeFakeDs('PROFESSIONAL'), new InMemoryAuthCacheAdapter());
  const allowedGuard = new CoreFeatureEntitlementGuard(undefined, allowedService);
  assert.equal(
    await allowedGuard.canActivate(makeContext(LockersControllerStub, 'list', { libraryId: LIB_A, branchId: BRANCH_A1 })),
    true,
  );
});

test('CoreFeatureEntitlementGuard validates request-supplied branchId belongs to libraryId for library-wide tokens', async () => {
  const FOREIGN_BRANCH = '00000000-0000-4000-8000-0000000000f9';
  const branchChecks: Array<unknown[]> = [];
  const ownershipDs = {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      if (sql.includes('FROM public.branches')) {
        branchChecks.push(params);
        return params[0] === BRANCH_A1 && params[1] === LIB_A ? [{ '?column?': 1 }] : [];
      }
      return [];
    },
  } as unknown as DataSource;
  const service = new CoreFeatureEntitlementService(makeFakeDs('PROFESSIONAL'), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service, ownershipDs);

  const makeReqCtx = (
    tenantContext: Record<string, unknown>,
    extra: { params?: Record<string, unknown>; query?: Record<string, unknown>; body?: Record<string, unknown> },
  ): ExecutionContext =>
    ({
      getClass: () => LockersControllerStub,
      getHandler: () => LockersControllerStub.prototype.list,
      switchToHttp: () => ({ getRequest: () => ({ tenantContext, ...extra }) }),
    }) as unknown as ExecutionContext;

  // Same-library branch in params / query / body passes
  assert.equal(await guard.canActivate(makeReqCtx({ libraryId: LIB_A }, { params: { branchId: BRANCH_A1 } })), true);
  assert.equal(await guard.canActivate(makeReqCtx({ libraryId: LIB_A }, { query: { branchId: BRANCH_A1 } })), true);
  assert.equal(await guard.canActivate(makeReqCtx({ libraryId: LIB_A }, { body: { branchId: BRANCH_A1 } })), true);
  assert.equal(branchChecks.length, 3);

  // Foreign branch fails closed with 403 FEATURE.BRANCH_SCOPE.FORBIDDEN
  await assert.rejects(
    () => guard.canActivate(makeReqCtx({ libraryId: LIB_A }, { query: { branchId: FOREIGN_BRANCH } })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'FEATURE.BRANCH_SCOPE.FORBIDDEN');
      return true;
    },
  );

  // Malformed branchId fails closed with 403 FEATURE.BRANCH_SCOPE.INVALID
  await assert.rejects(
    () => guard.canActivate(makeReqCtx({ libraryId: LIB_A }, { params: { branchId: 'not-a-uuid' } })),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'FEATURE.BRANCH_SCOPE.INVALID');
      return true;
    },
  );

  // Branch-pinned token ignores spoofed foreign branchId and skips DB override check
  const checksBeforePinned = branchChecks.length;
  assert.equal(
    await guard.canActivate(makeReqCtx({ libraryId: LIB_A, branchId: BRANCH_A1 }, { query: { branchId: FOREIGN_BRANCH } })),
    true,
  );
  assert.equal(branchChecks.length, checksBeforePinned);
});
