// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminFeaturesOverviewConflictException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import { formatFeaturesZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { createFeaturesOverviewHarness } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-tests/harness/features-overview.harness.js';

test('features-overview lists modules, toggles platform/plan levels, simulates API guard, and emits RAG', async () => {
  const {
    listQuery,
    toggleService,
    entitlementService,
    simulationService,
    stubs,
    superadminActor,
  } = createFeaturesOverviewHarness();

  const state = await listQuery.execute(superadminActor, {});
  assert.ok('items' in state);
  assert.equal(state.total, 4);
  assert.equal(state.summary.platformEnabledCount, 3);

  const toggled = await toggleService.execute(superadminActor, {
    moduleId: 'mod-webhooks',
    level: 'platform_default',
    enabled: true,
  });
  assert.equal(toggled.moduleState.platformDefault, true);

  await entitlementService.execute(superadminActor, {
    moduleId: 'mod-biometric',
    starterPlanAllowed: true,
    professionalPlanAllowed: true,
    enterprisePlanAllowed: true,
  });

  const simAllowed = await simulationService.simulate(superadminActor, {
    moduleId: 'mod-biometric',
    endpoint: '/api/v1/attendance/biometric',
    method: 'POST',
    planTier: 'Starter',
    tenantOverride: 'None',
  });
  assert.equal(simAllowed.allowed, true);
  assert.equal(simAllowed.httpStatus, 200);

  const simDenied = await simulationService.simulate(superadminActor, {
    moduleId: 'mod-biometric',
    endpoint: '/api/v1/attendance/biometric',
    method: 'POST',
    planTier: 'Starter',
    tenantOverride: 'Force_Disabled',
  });
  assert.equal(simDenied.allowed, false);
  assert.equal(simDenied.httpStatus, 403);

  const rag = await listQuery.execute(superadminActor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Features & Module Governance/);
  assert.ok(stubs.auditLog.length >= 2);
});

test('features-overview fails closed on uninitialized DataSource and rejects unknown module toggle', async () => {
  const unseededRepo = new SuperadminFeaturesOverviewSearchRepository(undefined);
  await assert.rejects(() => unseededRepo.allAsync(), /not initialized/i);

  const { toggleService, superadminActor } = createFeaturesOverviewHarness();
  await assert.rejects(
    () =>
      toggleService.execute(superadminActor, {
        moduleId: 'mod-does-not-exist',
        level: 'platform_default',
        enabled: false,
      }),
    /NOT_FOUND:mod-does-not-exist/,
  );
});

test('features-overview returns full 34 Admin + 37 Manager catalog with includeCatalog and locks CORE modules', async () => {
  const { listQuery, toggleService, entitlementService, superadminActor } = createFeaturesOverviewHarness();

  const adminCatalog = await listQuery.execute(superadminActor, {
    includeCatalog: true,
    portalScope: 'ADMIN',
  });
  assert.ok('items' in adminCatalog);
  assert.equal(adminCatalog.total, 34);

  const managerCatalog = await listQuery.execute(superadminActor, {
    includeCatalog: true,
    portalScope: 'MANAGER',
  });
  assert.ok('items' in managerCatalog);
  assert.equal(managerCatalog.total, 37);

  await assert.rejects(
    () =>
      toggleService.execute(superadminActor, {
        moduleId: 'admin:dashboard-overview',
        level: 'platform_default',
        enabled: false,
      }),
    SuperadminFeaturesOverviewConflictException,
  );

  await assert.rejects(
    () =>
      entitlementService.execute(superadminActor, {
        moduleId: 'manager:finance-collect-fee',
        starterPlanAllowed: false,
        professionalPlanAllowed: true,
        enterprisePlanAllowed: true,
      }),
    SuperadminFeaturesOverviewConflictException,
  );
});

test('Unit 16 regressions: saveAsync unwraps TypeORM RETURNING tuples and formats Zod issues cleanly', async () => {
  const tupleDs = {
    isInitialized: true,
    async transaction<T>(fn: (m: { query: (sql: string) => Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({ async query() { return [[], 0]; } });
    },
    async query() { return []; },
  };
  const repo = new SuperadminFeaturesOverviewSearchRepository(tupleDs as never);
  await assert.rejects(
    () => repo.saveAsync({
      moduleId: 'mod_deleted_test', key: 'deleted_test', name: 'Deleted', description: 'd',
      category: 'operations', minPlanTier: 'Starter', portalScope: 'BOTH', parentModuleId: null,
      isCore: false, apiEndpoints: [], platformDefault: true, starterPlanAllowed: true,
      professionalPlanAllowed: true, enterprisePlanAllowed: true, updatedAt: new Date().toISOString(),
    }),
    SuperadminFeaturesOverviewConflictException,
  );
  assert.equal(formatFeaturesZodIssues({ issues: [{ path: ['moduleId'], message: 'Required' }] }), 'moduleId: Required');
});

test('S4 & S7 regressions: simulate-guard inherits parent bundle plan state and summary/RAG include Custom count', async () => {
  const { listQuery, toggleService, simulationService, superadminActor } = createFeaturesOverviewHarness();

  await toggleService.execute(superadminActor, {
    moduleId: 'mod_staff',
    level: 'custom',
    enabled: true,
  });

  const childSim = await simulationService.simulate(superadminActor, {
    moduleId: 'admin:staff-directory',
    endpoint: '/api/v1/admin/staff',
    method: 'GET',
    planTier: 'Custom',
    tenantOverride: 'None',
  });
  assert.equal(childSim.allowed, true);
  assert.equal(childSim.httpStatus, 200);

  const state = await listQuery.execute(superadminActor, {});
  assert.ok('summary' in state);
  assert.equal(typeof state.summary.customEnabledCount, 'number');
  assert.ok(state.summary.customEnabledCount >= 1);

  const rag = await listQuery.execute(superadminActor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Custom=/);
});
