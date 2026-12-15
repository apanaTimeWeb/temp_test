// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-plans (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSPLANS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/fixtures/admin-members-plans-8states.fixture.js';
import { createAdminMembersPlansHarness } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/harness/admin-members-plans.harness.js';
import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import { AdminMembersPlansMapper } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';
import { AdminMembersPlansRepository } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans.repository.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';
import { AdminMembersPlansValidationException } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-exceptions/admin-members-plans.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminMembersPlans unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSPLANS_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSPLANS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersPlansHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersPlansListToRag(ADMINMEMBERSPLANS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-plans');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '4' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminMembersPlansRepository(new AdminMembersPlansMapper());
    const service = new AdminMembersPlansService(mockDs, repo);

    await assert.rejects(() => service.listPlans(undefined), AdminMembersPlansValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listPlans(libraryId, 'ACTIVE', 2, 10, 'Premium');
    assert.equal(res.meta?.total, 4);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });

  it('hydrates subscriber counts and allows updating branchApplicability and status', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const planId = '22222222-2222-4222-8222-222222222222';
    const updatedRow = {
      id: planId,
      library_id: libraryId,
      name: 'Annual Pro',
      price_minor: '1200000',
      currency: 'INR',
      duration_label: '1 Year',
      duration_days: 365,
      features: ['Locker'],
      shift_rates_minor: null,
      multi_shift_discount: '15',
      branch_applicability: 'North Campus',
      status: 'INACTIVE',
      subscribers: 12,
      created_at: '2026-12-01T00:00:00.000Z',
    };
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [updatedRow];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminMembersPlansRepository(new AdminMembersPlansMapper());
    const service = new AdminMembersPlansService(mockDs, repo);

    const res = await service.updatePlan(libraryId, planId, { branchApplicability: 'North Campus', status: 'INACTIVE' });
    assert.equal(res.data.branchApplicability, 'North Campus');
    assert.equal(res.data.status, 'INACTIVE');
    assert.equal(res.data.subscribers, 12);
    assert.equal(queries.some((q) => q.sql.includes('branch_applicability = COALESCE')), true);
  });
});
