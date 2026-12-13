// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-directory (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSDIRECTORY_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/fixtures/admin-members-directory-8states.fixture.js';
import { createAdminMembersDirectoryHarness } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/harness/admin-members-directory.harness.js';
import { mapAdminMembersDirectoryListToRag } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory-rag.mapper.js';
import { AdminMembersDirectoryMapper } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';
import { AdminMembersDirectoryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory.service.js';
import { AdminMembersDirectoryValidationException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminMembersDirectory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSDIRECTORY_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSDIRECTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersDirectoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersDirectoryListToRag(ADMINMEMBERSDIRECTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-directory');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '6' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminMembersDirectoryRepository(new AdminMembersDirectoryMapper());
    const service = new AdminMembersDirectoryService(mockDs, repo);

    await assert.rejects(() => service.listMembers(undefined), AdminMembersDirectoryValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listMembers(libraryId, undefined, 'ACTIVE', 2, 10, 'Aarav');
    assert.equal(res.meta?.total, 6);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
