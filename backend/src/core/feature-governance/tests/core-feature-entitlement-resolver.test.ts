// RESPONSIBILITY: Exhaustive unit tests for canonical 34+36 portal catalog and pure entitlement resolver precedence.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ADMIN_FEATURE_CATALOG,
  MANAGER_FEATURE_CATALOG,
  PORTAL_FEATURE_CATALOG,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import {
  isOverrideExpired,
  normalizePlanTier,
  resolveFeatureEntitlement,
  resolvePortalEntitlements,
} from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import type {
  FeatureModuleStateEntry,
  FeatureOverrideEntry,
} from '@/core/feature-governance/core-feature-entitlement.types.js';

const NOW_MS = Date.parse('2026-12-22T12:00:00.000Z');
const LIB_A = '00000000-0000-4000-8000-0000000000a1';
const BRANCH_A1 = '00000000-0000-4000-8000-0000000000b1';

test('canonical portal catalog maintains exact 1:1 counts (34 Admin + 37 Manager) with unique IDs', () => {
  assert.equal(ADMIN_FEATURE_CATALOG.length, 34);
  assert.equal(MANAGER_FEATURE_CATALOG.length, 37);
  assert.equal(PORTAL_FEATURE_CATALOG.length, 71);
  const ids = PORTAL_FEATURE_CATALOG.map((e) => e.moduleId);
  assert.equal(new Set(ids).size, 71);
  for (const entry of PORTAL_FEATURE_CATALOG) {
    assert.ok(entry.moduleId.startsWith(`${entry.portal.toLowerCase()}:`));
    assert.ok(entry.parentModuleId.startsWith('mod_'));
  }
});

test('normalizePlanTier maps known tiers accurately including explicit CUSTOM and defaults unknown conservatively to Starter', () => {
  assert.equal(normalizePlanTier('ENTERPRISE'), 'Enterprise');
  assert.equal(normalizePlanTier('Enterprise Annual'), 'Enterprise');
  assert.equal(normalizePlanTier('PROFESSIONAL'), 'Professional');
  assert.equal(normalizePlanTier('Pro Plan'), 'Professional');
  assert.equal(normalizePlanTier('CUSTOM'), 'Custom');
  assert.equal(normalizePlanTier('Custom Plan'), 'Custom');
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

test('SUSPENDED/EXPIRED/CANCELLED/past-expiry lock ALL operational modules (incl. isCore & L3 Force_Enabled) leaving strictly 3+2 Billing-Recovery screens', () => {
  const states = new Map<string, FeatureModuleStateEntry>([
    ['mod_lockers', { moduleId: 'mod_lockers', portalScope: 'BOTH', parentModuleId: null, isCore: false, platformDefault: false, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true }],
  ]);
  const overrides: FeatureOverrideEntry[] = [
    { id: 'ov-force-on', tenantId: LIB_A, branchId: null, portalScope: 'BOTH', moduleId: 'manager:accounting-expenses', overrideStatus: 'Force_Enabled', expiresAt: null, updatedAt: '2026-12-22T01:00:00.000Z' },
  ];

  const adminSuspended = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Enterprise',
    subscriptionStatus: 'SUSPENDED',
    moduleStates: states,
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(adminSuspended.isBillingRecoveryOnly, true);
  assert.deepEqual([...adminSuspended.enabledKeys].sort(), [
    'admin:settings-profile',
    'admin:settings-security',
    'admin:settings-support',
  ]);
  assert.equal(adminSuspended.decisions['admin:dashboard-overview']?.visibility, 'LOCKED');
  assert.equal(adminSuspended.decisions['admin:dashboard-overview']?.reason, 'SUBSCRIPTION_SUSPENDED');
  assert.equal(adminSuspended.decisions['admin:members-directory']?.visibility, 'LOCKED');
  assert.equal(adminSuspended.decisions['admin:finance-payments']?.visibility, 'LOCKED');
  assert.equal(adminSuspended.decisions['admin:lockers-matrix']?.visibility, 'HIDDEN');
  assert.equal(adminSuspended.decisions['admin:lockers-matrix']?.reason, 'GLOBAL_KILLSWITCH_OFF');
  assert.equal(adminSuspended.enabledKeys.length + adminSuspended.lockedKeys.length + adminSuspended.hiddenKeys.length, 34);

  const mgrSuspended = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'MANAGER',
    planTier: 'Enterprise',
    subscriptionStatus: 'SUSPENDED',
    moduleStates: states,
    overrides,
    nowMs: NOW_MS,
  });
  assert.deepEqual([...mgrSuspended.enabledKeys].sort(), [
    'manager:settings-help-support',
    'manager:settings-security',
  ]);
  assert.equal(mgrSuspended.decisions['manager:finance-collect-fee']?.visibility, 'LOCKED');
  assert.equal(mgrSuspended.decisions['manager:attendance-daily']?.visibility, 'LOCKED');
  assert.equal(mgrSuspended.decisions['manager:members-new-admission']?.visibility, 'LOCKED');
  assert.equal(mgrSuspended.decisions['manager:accounting-expenses']?.visibility, 'LOCKED');
  assert.equal(mgrSuspended.decisions['manager:accounting-expenses']?.reason, 'SUBSCRIPTION_SUSPENDED');

  const activePastExpiry = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'MANAGER',
    planTier: 'Enterprise',
    subscriptionStatus: 'ACTIVE',
    subscriptionExpired: true,
    moduleStates: new Map(),
    overrides,
    nowMs: NOW_MS,
  });
  assert.equal(activePastExpiry.subscriptionExpired, true);
  assert.equal(activePastExpiry.isBillingRecoveryOnly, true);
  assert.equal(activePastExpiry.decisions['manager:finance-collect-fee']?.reason, 'SUBSCRIPTION_EXPIRED');
  assert.deepEqual([...activePastExpiry.enabledKeys].sort(), [
    'manager:settings-help-support',
    'manager:settings-security',
  ]);

  const cancelledSnap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Enterprise',
    subscriptionStatus: 'CANCELLED',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(cancelledSnap.isBillingRecoveryOnly, true);
  assert.equal(cancelledSnap.decisions['admin:settings-profile']?.allowed, true);
  assert.equal(cancelledSnap.decisions['admin:members-directory']?.reason, 'SUBSCRIPTION_EXPIRED');
});

test('PAST_DUE/GRACE_PERIOD keep paid plan access with warning flag; DRAFT/NONE fall back to Starter', () => {
  const graceSnap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Professional',
    subscriptionStatus: 'GRACE_PERIOD',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(graceSnap.isGracePeriod, true);
  assert.equal(graceSnap.isBillingRecoveryOnly, false);
  assert.equal(graceSnap.decisions['admin:lockers-matrix']?.allowed, true);

  const pastDueSnap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Professional',
    subscriptionStatus: 'PAST_DUE',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(pastDueSnap.isGracePeriod, true);
  assert.equal(pastDueSnap.decisions['admin:accounting-expenses']?.allowed, true);

  const draftSnap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Enterprise',
    subscriptionStatus: 'DRAFT',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(draftSnap.planTier, 'Starter');
  assert.equal(draftSnap.decisions['admin:lockers-matrix']?.visibility, 'LOCKED');
  assert.equal(draftSnap.decisions['admin:dashboard-overview']?.allowed, true);

  const noneSnap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Enterprise',
    subscriptionStatus: 'NONE',
    moduleStates: new Map(),
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(noneSnap.planTier, 'Starter');
  assert.equal(noneSnap.decisions['admin:assets-register']?.visibility, 'LOCKED');
});

test('Custom tier fails closed when unconfigured, honors customPlanAllowed on child & parent bundles, and sync helper includes CUSTOM', async () => {
  const { planDefaultsForTier } = await import('@/core/feature-governance/core-feature-entitlement.catalog.js');
  const { syncPlanCapabilitiesToFeatureRecords } = await import('@/core/feature-governance/core-plan-capability-sync.helper.js');

  assert.equal(planDefaultsForTier('Starter').customPlanAllowed, false);
  assert.equal(planDefaultsForTier('Professional').customPlanAllowed, false);
  assert.equal(planDefaultsForTier('Enterprise').customPlanAllowed, false);

  const states = new Map<string, FeatureModuleStateEntry>([
    ['mod_staff', { moduleId: 'mod_staff', portalScope: 'BOTH', parentModuleId: null, isCore: false, platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: true }],
    ['admin:dashboard-reports', { moduleId: 'admin:dashboard-reports', portalScope: 'ADMIN', parentModuleId: 'mod_reports', isCore: false, platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: true }],
  ]);

  const snap = resolvePortalEntitlements({
    libraryId: LIB_A,
    portal: 'ADMIN',
    planTier: 'Custom',
    subscriptionStatus: 'ACTIVE',
    moduleStates: states,
    overrides: [],
    nowMs: NOW_MS,
  });
  assert.equal(snap.decisions['admin:dashboard-reports']?.allowed, true);
  assert.equal(snap.decisions['admin:staff-directory']?.allowed, true);
  assert.equal(snap.decisions['admin:staff-payroll']?.allowed, true);
  assert.equal(snap.decisions['admin:lockers-matrix']?.allowed, false);

  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  await syncPlanCapabilitiesToFeatureRecords(
    { async query(sql, params) { queries.push({ sql, params }); return []; } },
    'CUSTOM',
    { apiAccess: true, exportAccess: false },
  );
  assert.equal(queries.length, 2);
  assert.match(queries[0]!.sql, /custom_plan_allowed/);
  assert.deepEqual(queries[0]!.params, [true, ['mod_api_access']]);
  assert.deepEqual(queries[1]!.params, [false, ['mod_export_import']]);
});
