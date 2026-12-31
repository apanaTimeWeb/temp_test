// RESPONSIBILITY: Behavioral unit tests for branches-overview DTOs, KPIs, RAG, safe closure, and services (Rule 101).
// FLOW: tsc + node --test -> superadmin-branches-overview-use-cases.test.ts -> verifies real behavior.

import test from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource } from 'typeorm';

import {
  BranchCloseSafetyException,
  BranchNotFoundException,
  SuperadminBranchesOverviewException,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { mapBranchRow } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime-helpers.js';
import { SuperadminBranchesOverviewRuntimeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime.repository.js';
import { SuperadminBranchesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-search.repository.js';

import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { buildBranchesOverviewKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-read-model.domain.js';
import { BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-tests/harness/branches-overview.seed.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-tests/fixtures/superadmin-branches-overview-mock-scenarios.js';

test('8-state mock scenario catalog defines all required canonical states', () => {
  assert.equal(Object.keys(SUPERADMIN_BRANCHES_OVERVIEW_MOCK_SCENARIOS).length, 8);
});

test('branch directory query supports JSON envelope, RAG projection, and KPI summary', async () => {
  const auth = new SuperadminBranchesOverviewAuthorizationService();
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  const queryService = new SuperadminBranchesOverviewBranchDirectoryQueryService(auth, {
    async listBranches() {
      return {
        items: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS,
        meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      };
    },
  });

  const json = await queryService.listJson(actor, { page: 1, limit: 20 });
  assert.equal(json.data.length, 1);
  const rag = await queryService.listRag(actor, { page: 1, limit: 20 });
  assert.match(rag, /Connaught Place Reading Hall/);
  assert.doesNotMatch(rag, /vikram@libraryos\.example/);

  assert.deepEqual(buildBranchesOverviewKpiSummary(BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS), {
    totalBranches: 1,
    activeBranches: 1,
    suspendedBranches: 0,
    closedBranches: 0,
    totalCapacitySeats: 250,
  });
});

test('branch closure rejects unpaid dues or unreturned books before calling write port', async () => {
  const auth = new SuperadminBranchesOverviewAuthorizationService();
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  let called = false;
  const closeService = new SuperadminBranchesOverviewBranchCloseService(auth, {
    async closeBranch() {
      called = true;
      return BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0];
    },
  });

  await assert.rejects(
    closeService.execute(actor, '11111111-1111-4111-8111-111111111111', {
      branchId: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0].id,
      outstandingBooks: 2,
      memberDuesMinor: 0,
      closureNotes: 'Closing branch permanently',
    }),
    /validation/i,
  );
  assert.equal(called, false);

  const createService = new SuperadminBranchesOverviewBranchCreateService(auth, {
    async createBranch() {
      return BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0];
    },
  });
  await assert.rejects(createService.execute(actor, '11111111-1111-4111-8111-111111111111', { name: 'ab' }), /validation/i);

  const created = await createService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    name: 'North Reading Hub',
    libraryId: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0].libraryId,
    city: 'Patna',
    address: 'Boring Road, Patna',
    phone: '+91 9876543210',
    email: 'help@north.example',
    openingDate: '2026-12-23',
    workingHours: '06:00 AM - 10:00 PM',
  });
  assert.equal(created.success, true);
  assert.equal(created.statusCode, 201);
});

test('runtime repository fails closed when uninitialized and throws BranchNotFoundException on 0-row close', async () => {
  const uninitRepo = new SuperadminBranchesOverviewRuntimeRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listBranches({}), SuperadminBranchesOverviewException);

  const emptyDs = {
    isInitialized: true,
    query: async () => [],
  } as unknown as DataSource;
  const repo = new SuperadminBranchesOverviewRuntimeRepository(emptyDs);

  assert.equal('onModuleInit' in repo, false);
  await assert.rejects(
    () => repo.closeBranch('a1', 'k1', { branchId: '00000000-0000-4000-8000-000000000001', closureNotes: 'test' }),
    BranchNotFoundException,
  );
});

test('runtime close and status=closed enforce real DB unpaid dues while forceOverride allows audited decommissioning', async () => {
  const mapped = mapBranchRow({
    id: '00000000-0000-4000-8000-000000000010',
    library_id: '00000000-0000-4000-8000-000000000020',
    code: 'BR-MC-01',
    name: 'Main Campus',
    city: 'Patna',
    email: 'desk@lib.example',
    phone: '+919876543210',
    capacity: 120,
    configured_seats: 6,
    active_members: 4,
    member_dues_minor: '50000',
    admin_name: 'E2E Admin',
  });
  assert.equal(mapped.configuredSeats, 6);
  assert.equal(mapped.activeMembers, 4);
  assert.equal(mapped.memberDuesMinor, '50000');
  assert.equal(mapped.adminName, 'E2E Admin');
  assert.equal(mapped.managerEmail, '');
  assert.equal(mapped.managerPhone, '');

  const seenSql: string[] = [];
  const duesDs = {
    isInitialized: true,
    query: async (sql: string) => {
      seenSql.push(sql);
      if (sql.includes('FOR UPDATE')) return [{ library_id: '00000000-0000-4000-8000-000000000020', status: 'active' }];
      if (sql.includes('due_fee_minor')) return [{ dues_minor: '50000' }];
      if (sql.includes('UPDATE public.branches')) return [{ id: '00000000-0000-4000-8000-000000000010', library_id: '00000000-0000-4000-8000-000000000020', code: 'BR-MC-01', name: 'Main Campus', city: 'Patna', status: 'closed', revision: 1 }];
      return [];
    },
  } as unknown as DataSource;
  const repo = new SuperadminBranchesOverviewRuntimeRepository(duesDs);
  await assert.rejects(
    () => repo.closeBranch('a1', 'k1', { branchId: '00000000-0000-4000-8000-000000000010', closureNotes: 'Closing without override' }),
    BranchCloseSafetyException,
  );
  assert.ok(seenSql.some((q) => q.includes('FOR UPDATE')));
  assert.ok(seenSql.some((q) => q.includes('due_fee_minor') && q.includes('library_id = $2::uuid')));
  await assert.rejects(
    () => repo.updateBranchStatus('a1', '00000000-0000-4000-8000-000000000010', 'closed', 'Bypass attempt'),
    BranchCloseSafetyException,
  );
  const overridden = await repo.closeBranch('a1', 'k1', {
    branchId: '00000000-0000-4000-8000-000000000010',
    closureNotes: 'Decommissioning software instance',
    forceOverride: true,
  });
  assert.equal(overridden.status, 'closed');
  assert.ok(seenSql.some((q) => q.includes('UPDATE public.branches') && q.includes('library_id = $3::uuid')));

  const missingQueries: string[] = [];
  const missingRepo = new SuperadminBranchesOverviewRuntimeRepository({
    isInitialized: true,
    query: async (sql: string) => { missingQueries.push(sql); return []; },
  } as unknown as DataSource);
  await assert.rejects(
    () => missingRepo.closeBranch('a1', 'k1', { branchId: '00000000-0000-4000-8000-000000000099', closureNotes: 'Missing branch' }),
    BranchNotFoundException,
  );
  assert.equal(missingQueries.some((q) => q.includes('admin_members')), false);
});

test('branch close service accepts explicit forceOverride with unpaid dues and rejects non-override', async () => {
  const auth = new SuperadminBranchesOverviewAuthorizationService();
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  let capturedOverride = false;
  const service = new SuperadminBranchesOverviewBranchCloseService(auth, {
    async closeBranch(_actor, _key, payload) {
      capturedOverride = Boolean((payload as { forceOverride?: boolean }).forceOverride);
      return { ...BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0], status: 'closed' };
    },
  });
  await assert.rejects(
    () => service.execute(actor, '11111111-1111-4111-8111-111111111111', {
      branchId: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0].id,
      outstandingBooks: 0,
      memberDuesMinor: 50000,
      closureNotes: 'Closing with dues',
    }),
    /validation/i,
  );
  const res = await service.execute(actor, '11111111-1111-4111-8111-111111111111', {
    branchId: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0].id,
    outstandingBooks: 0,
    memberDuesMinor: 50000,
    closureNotes: 'Decommissioning branch software',
    forceOverride: true,
  });
  assert.equal(res.success, true);
  assert.equal(capturedOverride, true);
});

test('branch library lookup selects custom_plan_allowed, honors tenant overrides, and gates suspended subscriptions', async () => {
  const customLibId = '00000000-0000-4000-8000-000000000101';
  const suspendedLibId = '00000000-0000-4000-8000-000000000102';
  const executedSql: string[] = [];
  const mockDs = {
    isInitialized: true,
    async query(sql: string) {
      executedSql.push(sql);
      if (sql.includes('FROM public.libraries l')) {
        return [
          {
            id: customLibId, name: 'Custom Active Lib', library_status: 'ACTIVE',
            plan: 'CUSTOM', plan_name: 'Custom Hub', subscription_status: 'ACTIVE', is_expired: false,
            branch_limit: 5, seat_limit: 100, locker_limit: 20, current_branch_count: 1, used_seats: 10, used_lockers: 2,
          },
          {
            id: suspendedLibId, name: 'Suspended Custom Lib', library_status: 'ACTIVE',
            plan: 'CUSTOM', plan_name: 'Custom Hub', subscription_status: 'SUSPENDED', is_expired: false,
            branch_limit: 5, seat_limit: 100, locker_limit: 20, current_branch_count: 1, used_seats: 10, used_lockers: 2,
          },
        ];
      }
      if (sql.includes('FROM public.superadmin_features_overview_records')) {
        return [
          {
            module_id: 'mod_staff', portal_scope: 'BOTH', parent_module_id: null, is_core: false,
            platform_default: true, starter_plan_allowed: false, professional_plan_allowed: true,
            enterprise_plan_allowed: true, custom_plan_allowed: true,
          },
          {
            module_id: 'admin:dashboard-reports', portal_scope: 'ADMIN', parent_module_id: 'mod_reports', is_core: false,
            platform_default: true, starter_plan_allowed: false, professional_plan_allowed: true,
            enterprise_plan_allowed: true, custom_plan_allowed: true,
          },
        ];
      }
      if (sql.includes('FROM public.superadmin_features_tenant_overrides_records')) {
        return [
          {
            id: 'ov-custom-1', tenant_id: customLibId, branch_id: null, portal_scope: 'ADMIN',
            module_id: 'admin:lockers-matrix', override_status: 'Force_Enabled',
            expires_at: null, updated_at: '2026-12-30T00:00:00.000Z',
          },
        ];
      }
      return [];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBranchesOverviewSearchRepository(mockDs);
  const result = await repo.listLibraryLookup();
  assert.ok(executedSql.some((s) => s.includes('custom_plan_allowed')));

  const customLib = result.find((r) => r.id === customLibId)!;
  assert.ok(customLib.adminModules.enabled.some((m) => m.moduleId === 'admin:dashboard-reports'));
  assert.ok(customLib.adminModules.enabled.some((m) => m.moduleId === 'admin:staff-directory'));
  assert.ok(customLib.adminModules.enabled.some((m) => m.moduleId === 'admin:lockers-matrix'));

  const suspendedLib = result.find((r) => r.id === suspendedLibId)!;
  assert.equal(suspendedLib.adminModules.enabled.length, 3);
  assert.equal(suspendedLib.managerModules.enabled.length, 2);
});
