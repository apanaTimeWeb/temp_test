// RESPONSIBILITY: Exhaustive unit tests for canonical 34+36 portal catalog and pure entitlement resolver precedence.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ADMIN_FEATURE_CATALOG,
  MANAGER_FEATURE_CATALOG,
  PORTAL_FEATURE_CATALOG,
} from '../core-feature-entitlement.catalog.ts';
import {
  isOverrideExpired,
  normalizePlanTier,
  resolveFeatureEntitlement,
  resolvePortalEntitlements,
} from '../core-feature-entitlement-resolver.ts';
import type {
  FeatureModuleStateEntry,
  FeatureOverrideEntry,
} from '../core-feature-entitlement.types.ts';

const NOW_MS = Date.parse('2026-12-22T12:00:00.000Z');
const LIB_A = '00000000-0000-4000-8000-0000000000a1';
const BRANCH_A1 = '00000000-0000-4000-8000-0000000000b1';

test('canonical portal catalog maintains exact 1:1 counts (34 Admin + 36 Manager) with unique IDs', () => {
  assert.equal(ADMIN_FEATURE_CATALOG.length, 34);
  assert.equal(MANAGER_FEATURE_CATALOG.length, 36);
  assert.equal(PORTAL_FEATURE_CATALOG.length, 70);
  const ids = PORTAL_FEATURE_CATALOG.map((e) => e.moduleId);
  assert.equal(new Set(ids).size, 70);
  for (const entry of PORTAL_FEATURE_CATALOG) {
    assert.ok(entry.moduleId.startsWith(`${entry.portal.toLowerCase()}:`));
    assert.ok(entry.parentModuleId.startsWith('mod_'));
  }
});

test('normalizePlanTier maps known tiers accurately and defaults unknown/CUSTOM conservatively to Starter', () => {
  assert.equal(normalizePlanTier('ENTERPRISE'), 'Enterprise');
  assert.equal(normalizePlanTier('Enterprise Annual'), 'Enterprise');
  assert.equal(normalizePlanTier('PROFESSIONAL'), 'Professional');
  assert.equal(normalizePlanTier('Pro Plan'), 'Professional');
  assert.equal(normalizePlanTier('CUSTOM'), 'Starter');
  assert.equal(normalizePlanTier(null), 'Starter');
  assert.equal(normalizePlanTier('UNKNOWN_TIER'), 'Starter');
});

test('isOverrideExpired treats date-only expiry as end-of-day UTC and unparseable values as expired', () => {
  assert.equal(isOverrideExpired(null, NOW_MS), false);
  assert.equal(isOverrideExpired('2026-12-22', NOW_MS), false);
  assert.equal(isOverrideExpired('2026-12-21', NOW_MS), true);
  assert.equal(isOverrideExpired('2026-12-22T11:59:59.000Z', NOW_MS), true);
  assert.equal(isOverrideExpired('2026-12-22T12:00:01.000Z', NOW_MS), false);
  assert.equal(isOverrideExpired('not-a-valid-date', NOW_MS), true);
});

test('CORE_REQUIRED cannot be blocked by killswitch, tenant/branch Force_Disabled, or Starter plan', () => {
  const states = new Map<string, FeatureModuleStateEntry>([
    ['mod_members', { moduleId: 'mod_members', portalScope: 'BOTH', parentModuleId: null, isCore: false, platformDefault: false, starterPlanAllowed: false, professionalPlanAllowed: false, enterprisePlanAllowed: false }],
    ['admin:members-directory', { moduleId: 'admin:members-directory', portalScope: 'ADMIN', parentModuleId: 'mod_members', isCore: true, platformDefault: false, starterPlanAllowed: false, professionalPlanAllowed: false, enterprisePlanAllowed: false }],
  ]);
  const overrides: FeatureOverrideEntry[] = [
    { id: 'ov-1', tenantId: LIB_A, branchId: BRANCH_A1, portalScope: 'ADMIN', moduleId: 'admin:members-directory', overrideStatus: 'Force_Disabled', expiresAt: null, updatedAt: '2026-12-22T00:00:00.000Z' },
  ];
  const decision = resolveFeatureEntitlement({
    moduleId: 'admin:members-directory',
    portal: 'ADMIN',
    planTier: 'Starter',
    branchId: BRANCH_A1,
    moduleStates: states,
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.visibility, 'VISIBLE');
  assert.equal(decision.reason, 'CORE_REQUIRED');
  assert.equal(decision.upgradeAvailable, false);
});

test('L1 killswitch (granular or parent) ALWAYS hides non-core modules even with Force_Enabled override', () => {
  const states = new Map<string, FeatureModuleStateEntry>([
    ['mod_lockers', { moduleId: 'mod_lockers', portalScope: 'BOTH', parentModuleId: null, isCore: false, platformDefault: false, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true }],
  ]);
  const overrides: FeatureOverrideEntry[] = [
    { id: 'ov-2', tenantId: LIB_A, branchId: null, portalScope: 'BOTH', moduleId: 'manager:lockers-management', overrideStatus: 'Force_Enabled', expiresAt: null, updatedAt: '2026-12-22T00:00:00.000Z' },
  ];
  const d = resolveFeatureEntitlement({
    moduleId: 'manager:lockers-management',
    portal: 'MANAGER',
    planTier: 'Enterprise',
    moduleStates: states,
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(d.allowed, false);
  assert.equal(d.visibility, 'HIDDEN');
  assert.equal(d.reason, 'GLOBAL_KILLSWITCH_OFF');
  assert.equal(d.upgradeAvailable, false);
});

test('Admin and Manager portal overrides are isolated; Force_Disabled hides and Plan_Locked locks with upgrade', () => {
  const overrides: FeatureOverrideEntry[] = [
    { id: 'ov-mgr', tenantId: LIB_A, branchId: null, portalScope: 'MANAGER', moduleId: 'manager:accounting-expenses', overrideStatus: 'Force_Disabled', expiresAt: null, updatedAt: '2026-12-22T01:00:00.000Z' },
  ];
  const adminExpenses = resolveFeatureEntitlement({
    moduleId: 'admin:accounting-expenses',
    portal: 'ADMIN',
    planTier: 'Professional',
    moduleStates: new Map(),
    overrides,
    nowMs: NOW_MS,
  });
  const managerExpenses = resolveFeatureEntitlement({
    moduleId: 'manager:accounting-expenses',
    portal: 'MANAGER',
    planTier: 'Professional',
    moduleStates: new Map(),
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(adminExpenses.allowed, true);
  assert.equal(adminExpenses.visibility, 'VISIBLE');
  assert.equal(adminExpenses.reason, 'PLAN_INCLUDED');

  assert.equal(managerExpenses.allowed, false);
  assert.equal(managerExpenses.visibility, 'HIDDEN');
  assert.equal(managerExpenses.reason, 'TENANT_FORCE_DISABLED');
  assert.equal(managerExpenses.upgradeAvailable, false);

  const starterLockers = resolveFeatureEntitlement({
    moduleId: 'admin:lockers-matrix',
    portal: 'ADMIN',
    planTier: 'Starter',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(starterLockers.allowed, false);
  assert.equal(starterLockers.visibility, 'LOCKED');
  assert.equal(starterLockers.reason, 'PLAN_LOCKED');
  assert.equal(starterLockers.upgradeAvailable, true);
});

test('branch override beats tenant override; granular beats parent; expired override falls through to plan', () => {
  const overrides: FeatureOverrideEntry[] = [
    { id: 'ov-tenant-parent', tenantId: LIB_A, branchId: null, portalScope: 'BOTH', moduleId: 'mod_whatsapp', overrideStatus: 'Force_Enabled', expiresAt: null, updatedAt: '2026-12-22T01:00:00.000Z' },
    { id: 'ov-branch-granular', tenantId: LIB_A, branchId: BRANCH_A1, portalScope: 'MANAGER', moduleId: 'manager:communication-whatsapp-logs', overrideStatus: 'Force_Disabled', expiresAt: null, updatedAt: '2026-12-22T02:00:00.000Z' },
    { id: 'ov-expired', tenantId: LIB_A, branchId: null, portalScope: 'ADMIN', moduleId: 'admin:assets-register', overrideStatus: 'Force_Enabled', expiresAt: '2026-12-20', updatedAt: '2026-12-20T00:00:00.000Z' },
  ];
  const branchDecision = resolveFeatureEntitlement({
    moduleId: 'manager:communication-whatsapp-logs',
    portal: 'MANAGER',
    planTier: 'Starter',
    branchId: BRANCH_A1,
    moduleStates: new Map(),
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(branchDecision.allowed, false);
  assert.equal(branchDecision.visibility, 'HIDDEN');
  assert.equal(branchDecision.reason, 'BRANCH_FORCE_DISABLED');

  const expiredDecision = resolveFeatureEntitlement({
    moduleId: 'admin:assets-register',
    portal: 'ADMIN',
    planTier: 'Starter',
    moduleStates: new Map(),
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(expiredDecision.allowed, false);
  assert.equal(expiredDecision.visibility, 'LOCKED');
  assert.equal(expiredDecision.reason, 'PLAN_LOCKED');

  const unknownDecision = resolveFeatureEntitlement({
    moduleId: 'admin:non-existent',
    portal: 'ADMIN',
    planTier: 'Enterprise',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(unknownDecision.allowed, false);
  assert.equal(unknownDecision.visibility, 'HIDDEN');
  assert.equal(unknownDecision.reason, 'UNKNOWN_MODULE');
});

test('resolvePortalEntitlements partitions all keys into enabledKeys, lockedKeys, and hiddenKeys cleanly', () => {
  const snap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Starter',
    moduleStates: new Map(),
    overrides: [
      { id: 'ov-hide', tenantId: LIB_A, branchId: null, portalScope: 'ADMIN', moduleId: 'admin:lockers-matrix', overrideStatus: 'Force_Disabled', expiresAt: null, updatedAt: '2026-12-22T01:00:00.000Z' },
    ],
    nowMs: NOW_MS,
  });
  assert.equal(snap.enabledKeys.length + snap.lockedKeys.length + snap.hiddenKeys.length, 34);
  assert.ok(snap.hiddenKeys.includes('admin:lockers-matrix'));
  assert.ok(snap.lockedKeys.includes('admin:accounting-expenses'));
  assert.ok(snap.enabledKeys.includes('admin:dashboard-overview'));
});
