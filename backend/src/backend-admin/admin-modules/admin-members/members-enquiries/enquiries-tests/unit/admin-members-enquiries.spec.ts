// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-enquiries (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSENQUIRIES_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-tests/fixtures/admin-members-enquiries-8states.fixture.js';
import { createAdminMembersEnquiriesHarness } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-tests/harness/admin-members-enquiries.harness.js';
import { mapAdminMembersEnquiriesListToRag } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries-rag.mapper.js';
import { AdminMembersEnquiriesMapper } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';
import { AdminMembersEnquiriesValidationException } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminMembersEnquiries unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSENQUIRIES_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSENQUIRIES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersEnquiriesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersEnquiriesListToRag(ADMINMEMBERSENQUIRIES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-enquiries');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminMembersEnquiriesRepository(new AdminMembersEnquiriesMapper());
    const service = new AdminMembersEnquiriesService(mockDs, repo);

    await assert.rejects(() => service.listEnquiries(undefined), AdminMembersEnquiriesValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listEnquiries(libraryId, undefined, 'NEW', 2, 10, 'Rohan');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
