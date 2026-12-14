// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-coupons (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSCOUPONS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/fixtures/admin-members-coupons-8states.fixture.js';
import { createAdminMembersCouponsHarness } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/harness/admin-members-coupons.harness.js';
import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';
import { AdminMembersCouponsMapper } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';
import { AdminMembersCouponsRepository } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons.repository.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';
import { AdminMembersCouponsValidationException } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-exceptions/admin-members-coupons.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminMembersCoupons unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSCOUPONS_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSCOUPONS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersCouponsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersCouponsListToRag(ADMINMEMBERSCOUPONS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-coupons');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId, rejects PERCENT > 100, and returns paginated meta', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '3' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminMembersCouponsRepository(new AdminMembersCouponsMapper());
    const service = new AdminMembersCouponsService(mockDs, repo);

    await assert.rejects(() => service.listCoupons(undefined), AdminMembersCouponsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    await assert.rejects(
      () => service.createCoupon(libraryId, { code: 'BAD150', discountType: 'PERCENT', discountValue: 150, validUntil: '2027-12-31' }),
      AdminMembersCouponsValidationException,
    );

    const res = await service.listCoupons(libraryId, 'ACTIVE', 2, 10, 'WELCOME');
    assert.equal(res.meta?.total, 3);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
