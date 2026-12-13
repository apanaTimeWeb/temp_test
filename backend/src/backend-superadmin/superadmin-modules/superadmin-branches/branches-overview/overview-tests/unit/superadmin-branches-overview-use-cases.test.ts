// RESPONSIBILITY: Behavioral unit tests for branches-overview DTOs, KPIs, RAG, safe closure, and services (Rule 101).
// FLOW: tsc + node --test -> superadmin-branches-overview-use-cases.test.ts -> verifies real behavior.

import test from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource } from 'typeorm';

import {
  BranchNotFoundException,
  SuperadminBranchesOverviewException,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SuperadminBranchesOverviewRuntimeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime.repository.js';

import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { SuperadminBranchesOverviewManagerTransferService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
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

  const transferService = new SuperadminBranchesOverviewManagerTransferService(auth, {
    async transferManager() {
      return BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0];
    },
  });
  const transferred = await transferService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    branchId: BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS[0].id,
    newManagerName: 'Ananya Rao',
    newManagerEmail: 'ananya@libraryos.example',
    newManagerPhone: '+91 9876543219',
    reason: 'Regional rotation approved by superadmin',
  });
  assert.equal(transferred.success, true);
});

test('runtime repository fails closed when uninitialized and throws BranchNotFoundException on 0-row close/transfer', async () => {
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
  await assert.rejects(
    () =>
      repo.transferManager('a1', 'k2', {
        branchId: '00000000-0000-4000-8000-000000000001',
        newManagerName: 'A',
        newManagerEmail: 'a@b.com',
        newManagerPhone: '+919876543210',
      }),
    BranchNotFoundException,
  );
});
