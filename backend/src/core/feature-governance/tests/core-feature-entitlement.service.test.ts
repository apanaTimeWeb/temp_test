// RESPONSIBILITY: Behavioral tests for CoreFeatureEntitlementService (DB resolution, caching, targeted invalidation, fail-closed).
import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { InMemoryAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

const LIB_A = '00000000-0000-4000-8000-0000000000a1';
const LIB_B = '00000000-0000-4000-8000-0000000000a2';

function createFakeEntitlementDataSource() {
  let queryCount = 0;
  let planByLib = new Map<string, string>([
    [LIB_A, 'STARTER'],
    [LIB_B, 'ENTERPRISE'],
  ]);
  let overrides: Array<Record<string, unknown>> = [
    {
      id: 'ov-1',
      tenant_id: LIB_A,
      branch_id: null,
      portal_scope: 'MANAGER',
      module_id: 'manager:accounting-expenses',
      override_status: 'Force_Disabled',
      expires_at: null,
      updated_at: '2026-12-22T01:00:00.000Z',
    },
  ];
  let states: Array<Record<string, unknown>> = [];

  const ds = {
    isInitialized: true,
    get queryCount() {
      return queryCount;
    },
    setPlan(libId: string, tier: string) {
      planByLib.set(libId, tier);
    },
    setStates(next: Array<Record<string, unknown>>) {
      states = next;
    },
    setOverrides(next: Array<Record<string, unknown>>) {
      overrides = next;
    },
    async query(sql: string, params: unknown[] = []) {
      queryCount += 1;
      if (sql.includes('superadmin_features_overview_records')) return states;
      if (sql.includes('superadmin_features_tenant_overrides_records')) {
        return overrides.filter((o) => o.tenant_id === String(params[0]));
      }
      if (sql.includes('FROM public.libraries')) {
        return [{
          plan_tier: planByLib.get(String(params[0])) ?? 'Starter',
          subscription_status: 'ACTIVE',
          is_expired: false,
          is_future: false,
          library_status: 'ACTIVE',
        }];
      }
      return [];
    },
  };
  return ds;
}

test('CoreFeatureEntitlementService resolves DB state, caches snapshots, and invalidates cleanly', async () => {
  const fakeDs = createFakeEntitlementDataSource();
  const cache = new InMemoryAuthCacheAdapter();
  const service = new CoreFeatureEntitlementService(fakeDs as unknown as DataSource, cache);

  const first = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'MANAGER' });
  assert.equal(first.planTier, 'Starter');
  assert.equal(first.decisions['manager:accounting-expenses']?.visibility, 'HIDDEN');
  assert.equal(first.decisions['manager:lockers-management']?.visibility, 'LOCKED');
  assert.equal(first.decisions['manager:dashboard-overview']?.visibility, 'VISIBLE');
  const countAfterFirst = fakeDs.queryCount;
  assert.equal(countAfterFirst, 3);

  const second = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'MANAGER' });
  assert.equal(second.planTier, 'Starter');
  assert.equal(fakeDs.queryCount, countAfterFirst);

  const libB = await service.getPortalSnapshot({ libraryId: LIB_B, portal: 'MANAGER' });
  assert.equal(libB.planTier, 'Enterprise');
  assert.equal(libB.decisions['manager:lockers-management']?.visibility, 'VISIBLE');
  const countWithLibB = fakeDs.queryCount;

  fakeDs.setPlan(LIB_A, 'PROFESSIONAL');
  fakeDs.setOverrides([]);
  await service.invalidateTenant(LIB_A);

  const libAAfter = await service.checkModuleAccess({
    libraryId: LIB_A,
    portal: 'MANAGER',
    moduleId: 'manager:accounting-expenses',
  });
  assert.equal(libAAfter.allowed, true);
  assert.equal(libAAfter.visibility, 'VISIBLE');

  const libBCached = await service.getPortalSnapshot({ libraryId: LIB_B, portal: 'MANAGER' });
  assert.equal(libBCached.planTier, 'Enterprise');
  assert.equal(fakeDs.queryCount, countWithLibB + 2);

  fakeDs.setStates([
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
  ]);
  await service.invalidateAll();
  const killed = await service.checkModuleAccess({
    libraryId: LIB_B,
    portal: 'ADMIN',
    moduleId: 'admin:lockers-matrix',
  });
  assert.equal(killed.allowed, false);
  assert.equal(killed.visibility, 'HIDDEN');
  assert.equal(killed.reason, 'GLOBAL_KILLSWITCH_OFF');
});

test('CoreFeatureEntitlementService fails closed when DataSource is uninitialized (keeps ONLY Billing-Recovery visible)', async () => {
  const service = new CoreFeatureEntitlementService(undefined, new InMemoryAuthCacheAdapter());
  const snap = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'ADMIN' });
  assert.equal(snap.lockedKeys.length, 0);
  assert.equal(snap.subscriptionStatus, 'UNKNOWN');
  assert.equal(snap.isBillingRecoveryOnly, true);
  assert.equal(snap.decisions['admin:settings-support']?.allowed, true);
  assert.equal(snap.decisions['admin:settings-profile']?.allowed, true);
  assert.equal(snap.decisions['admin:dashboard-overview']?.allowed, false);
  assert.equal(snap.decisions['admin:dashboard-overview']?.visibility, 'HIDDEN');
  assert.equal(snap.decisions['admin:lockers-matrix']?.allowed, false);
  assert.equal(snap.decisions['admin:lockers-matrix']?.visibility, 'HIDDEN');
  assert.equal(snap.decisions['admin:lockers-matrix']?.upgradeAvailable, false);
});

test('CoreFeatureEntitlementService locks operational modules when library.status=SUSPENDED or starts_at is in future', async () => {
  const ds = {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      if (sql.includes('FROM public.libraries')) {
        if (String(params[0]) === LIB_A) {
          return [{ plan_tier: 'ENTERPRISE', subscription_status: 'ACTIVE', is_expired: false, is_future: false, library_status: 'SUSPENDED' }];
        }
        return [{ plan_tier: 'ENTERPRISE', subscription_status: 'ACTIVE', is_expired: false, is_future: true, library_status: 'ACTIVE' }];
      }
      return [];
    },
  } as unknown as DataSource;
  const service = new CoreFeatureEntitlementService(ds, new InMemoryAuthCacheAdapter());
  const libSuspended = await service.getPortalSnapshot({ libraryId: LIB_A, portal: 'MANAGER' });
  assert.equal(libSuspended.isBillingRecoveryOnly, true);
  assert.equal(libSuspended.librarySuspended, true);
  assert.equal(libSuspended.decisions['manager:finance-collect-fee']?.reason, 'SUBSCRIPTION_SUSPENDED');
  assert.equal(libSuspended.decisions['manager:settings-help-support']?.allowed, true);

  const fallbackCheck = await service.checkModuleAccess({
    libraryId: LIB_A,
    portal: 'MANAGER',
    moduleId: 'manager:unlisted-module',
  });
  assert.equal(fallbackCheck.allowed, false);
  assert.equal(fallbackCheck.reason, 'UNKNOWN_MODULE');

  const futureSub = await service.getPortalSnapshot({ libraryId: LIB_B, portal: 'ADMIN' });
  assert.equal(futureSub.planTier, 'Starter');
  assert.equal(futureSub.librarySuspended, false);
  assert.equal(futureSub.decisions['admin:assets-register']?.visibility, 'LOCKED');
});
