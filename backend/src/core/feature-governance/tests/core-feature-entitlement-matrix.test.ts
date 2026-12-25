// RESPONSIBILITY: End-to-end cross-portal entitlement matrix tests verifying Guard + Service + Cache invalidation across Admin, Manager, tenants, branches, killswitch, and plan downgrade/upgrade.
import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

const LIB_A = '00000000-0000-4000-8000-0000000000a1';
const LIB_B = '00000000-0000-4000-8000-0000000000a2';
const BRANCH_A1 = '00000000-0000-4000-8000-0000000000b1';
const BRANCH_A2 = '00000000-0000-4000-8000-0000000000b2';

@RequireFeature('admin:lockers-matrix')
class AdminLockersCtrl {
  list() { return []; }
}

@RequireFeature('manager:lockers-management')
class ManagerLockersCtrl {
  list() { return []; }
}

@RequireFeature('admin:accounting-expenses')
class AdminExpensesCtrl {
  list() { return []; }
}

@RequireFeature('manager:accounting-expenses')
class ManagerExpensesCtrl {
  list() { return []; }
}

@RequireFeature('manager:finance-collect-fee')
class ManagerCoreFeeCtrl {
  collect() { return {}; }
}

interface MutableStore {
  tiers: Record<string, string>;
  states: Array<Record<string, unknown>>;
  overrides: Array<Record<string, unknown>>;
  savedHistoricalRows: number;
}

function makeMutableDs(store: MutableStore): DataSource {
  return {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      if (sql.includes('superadmin_features_overview_records')) return store.states;
      if (sql.includes('superadmin_features_tenant_overrides_records')) {
        const tenantId = String(params[0]);
        return store.overrides.filter((o) => String(o.tenant_id) === tenantId);
      }
      if (sql.includes('FROM public.libraries')) {
        const libId = String(params[0]);
        return [{
          plan_tier: store.tiers[libId] ?? 'STARTER',
          subscription_status: 'ACTIVE',
          is_expired: false,
          is_future: false,
          library_status: 'ACTIVE',
        }];
      }
      return [];
    },
  } as unknown as DataSource;
}

function ctx(cls: new () => object, method: string, libraryId: string, branchId?: string): ExecutionContext {
  const handler = (cls.prototype as Record<string, (...args: unknown[]) => unknown>)[method]!;
  return {
    getClass: () => cls,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => ({ tenantContext: { libraryId, branchId } }),
    }),
  } as unknown as ExecutionContext;
}

async function assertForbidden(
  guard: CoreFeatureEntitlementGuard,
  context: ExecutionContext,
  expectedCode: 'FEATURE.MODULE.LOCKED' | 'FEATURE.MODULE.DISABLED',
  expectedUpgrade: boolean,
) {
  await assert.rejects(
    () => guard.canActivate(context),
    (err: unknown) => {
      assert.ok(err instanceof ForbiddenException);
      const body = err.getResponse() as { errorCode: string; details: { upgradeAvailable: boolean } };
      assert.equal(body.errorCode, expectedCode);
      assert.equal(body.details.upgradeAvailable, expectedUpgrade);
      return true;
    },
  );
}

test('Scenario A: global parent killswitch on mod_lockers blocks both Admin & Manager across all tenants; re-enable restores after invalidateAll', async () => {
  const store: MutableStore = {
    tiers: { [LIB_A]: 'ENTERPRISE', [LIB_B]: 'PROFESSIONAL' },
    states: [
      {
        module_id: 'mod_lockers',
        portal_scope: 'BOTH',
        parent_module_id: null,
        is_core: false,
        platform_default: false,
        starter_plan_allowed: true,
        professional_plan_allowed: true,
        enterprise_plan_allowed: true,
      },
    ],
    overrides: [
      {
        id: 'ov-force-on',
        tenant_id: LIB_A,
        branch_id: null,
        portal_scope: 'ADMIN',
        module_id: 'admin:lockers-matrix',
        override_status: 'Force_Enabled',
        expires_at: null,
        updated_at: '2026-12-22T01:00:00.000Z',
      },
    ],
    savedHistoricalRows: 12,
  };
  const service = new CoreFeatureEntitlementService(makeMutableDs(store), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);

  await assertForbidden(guard, ctx(AdminLockersCtrl, 'list', LIB_A), 'FEATURE.MODULE.DISABLED', false);
  await assertForbidden(guard, ctx(ManagerLockersCtrl, 'list', LIB_A), 'FEATURE.MODULE.DISABLED', false);
  await assertForbidden(guard, ctx(AdminLockersCtrl, 'list', LIB_B), 'FEATURE.MODULE.DISABLED', false);
  assert.equal(await guard.canActivate(ctx(ManagerCoreFeeCtrl, 'collect', LIB_A)), true);

  store.states[0]!.platform_default = true;
  await service.invalidateAll();

  assert.equal(await guard.canActivate(ctx(AdminLockersCtrl, 'list', LIB_A)), true);
  assert.equal(await guard.canActivate(ctx(ManagerLockersCtrl, 'list', LIB_B)), true);
  assert.equal(store.savedHistoricalRows, 12);
});

test('Scenario B: Manager-only Force_Disabled isolates Admin on Library A and leaves Library B completely unaffected', async () => {
  const store: MutableStore = {
    tiers: { [LIB_A]: 'PROFESSIONAL', [LIB_B]: 'PROFESSIONAL' },
    states: [],
    overrides: [
      {
        id: 'ov-mgr-exp',
        tenant_id: LIB_A,
        branch_id: null,
        portal_scope: 'MANAGER',
        module_id: 'manager:accounting-expenses',
        override_status: 'Force_Disabled',
        expires_at: null,
        updated_at: '2026-12-22T01:00:00.000Z',
      },
    ],
    savedHistoricalRows: 8,
  };
  const service = new CoreFeatureEntitlementService(makeMutableDs(store), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);

  await assertForbidden(guard, ctx(ManagerExpensesCtrl, 'list', LIB_A, BRANCH_A1), 'FEATURE.MODULE.DISABLED', false);
  assert.equal(await guard.canActivate(ctx(AdminExpensesCtrl, 'list', LIB_A, BRANCH_A1)), true);
  assert.equal(await guard.canActivate(ctx(ManagerExpensesCtrl, 'list', LIB_B)), true);
  assert.equal(await guard.canActivate(ctx(AdminExpensesCtrl, 'list', LIB_B)), true);
});

test('Scenario C: Branch override beats tenant override; sibling branch inherits tenant Force_Enabled', async () => {
  const store: MutableStore = {
    tiers: { [LIB_A]: 'STARTER' },
    states: [],
    overrides: [
      {
        id: 'ov-tenant-on',
        tenant_id: LIB_A,
        branch_id: null,
        portal_scope: 'ADMIN',
        module_id: 'admin:lockers-matrix',
        override_status: 'Force_Enabled',
        expires_at: null,
        updated_at: '2026-12-22T01:00:00.000Z',
      },
      {
        id: 'ov-branch-off',
        tenant_id: LIB_A,
        branch_id: BRANCH_A1,
        portal_scope: 'ADMIN',
        module_id: 'admin:lockers-matrix',
        override_status: 'Force_Disabled',
        expires_at: null,
        updated_at: '2026-12-22T02:00:00.000Z',
      },
    ],
    savedHistoricalRows: 5,
  };
  const service = new CoreFeatureEntitlementService(makeMutableDs(store), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);

  await assertForbidden(guard, ctx(AdminLockersCtrl, 'list', LIB_A, BRANCH_A1), 'FEATURE.MODULE.DISABLED', false);
  assert.equal(await guard.canActivate(ctx(AdminLockersCtrl, 'list', LIB_A, BRANCH_A2)), true);
});

test('Scenario D: Plan downgrade locks paid modules with upgradeAvailable=true without data loss; upgrade restores access', async () => {
  const store: MutableStore = {
    tiers: { [LIB_A]: 'PROFESSIONAL' },
    states: [],
    overrides: [],
    savedHistoricalRows: 42,
  };
  const service = new CoreFeatureEntitlementService(makeMutableDs(store), new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);

  assert.equal(await guard.canActivate(ctx(AdminLockersCtrl, 'list', LIB_A)), true);

  store.tiers[LIB_A] = 'STARTER';
  await service.invalidateTenant(LIB_A);

  await assertForbidden(guard, ctx(AdminLockersCtrl, 'list', LIB_A), 'FEATURE.MODULE.LOCKED', true);
  assert.equal(await guard.canActivate(ctx(ManagerCoreFeeCtrl, 'collect', LIB_A)), true);
  assert.equal(store.savedHistoricalRows, 42);

  store.tiers[LIB_A] = 'PROFESSIONAL';
  await service.invalidateTenant(LIB_A);

  assert.equal(await guard.canActivate(ctx(AdminLockersCtrl, 'list', LIB_A)), true);
  const adminSnap = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'ADMIN', branchId: null });
  const managerSnap = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'MANAGER', branchId: null });
  assert.equal(adminSnap.enabledKeys.length + adminSnap.lockedKeys.length + adminSnap.hiddenKeys.length, 34);
  assert.equal(managerSnap.enabledKeys.length + managerSnap.lockedKeys.length + managerSnap.hiddenKeys.length, 36);
  const adminUnion = new Set([...adminSnap.enabledKeys, ...adminSnap.lockedKeys, ...adminSnap.hiddenKeys]);
  const managerUnion = new Set([...managerSnap.enabledKeys, ...managerSnap.lockedKeys, ...managerSnap.hiddenKeys]);
  assert.equal(adminUnion.size, 34);
  assert.equal(managerUnion.size, 36);
});

@RequireFeature('manager:settings-help-support')
class ManagerBillingRecoveryCtrl {
  tickets() { return []; }
}

test('Scenario E: uninitialized DataSource fails closed (strictly Billing-Recovery allowed; operational core & non-core hidden)', async () => {
  const offlineDs = { isInitialized: false, async query() { return []; } } as unknown as DataSource;
  const service = new CoreFeatureEntitlementService(offlineDs, new InMemoryAuthCacheAdapter());
  const guard = new CoreFeatureEntitlementGuard(undefined, service);

  assert.equal(await guard.canActivate(ctx(ManagerBillingRecoveryCtrl, 'tickets', LIB_A)), true);
  await assertForbidden(guard, ctx(ManagerCoreFeeCtrl, 'collect', LIB_A), 'FEATURE.MODULE.DISABLED', false);
  await assertForbidden(guard, ctx(AdminLockersCtrl, 'list', LIB_A), 'FEATURE.MODULE.DISABLED', false);
  await assertForbidden(guard, ctx(ManagerExpensesCtrl, 'list', LIB_A), 'FEATURE.MODULE.DISABLED', false);
});
