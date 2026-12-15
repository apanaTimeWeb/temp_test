// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-blacklist (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSBLACKLIST_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/fixtures/admin-members-blacklist-8states.fixture.js';
import { createAdminMembersBlacklistHarness } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/harness/admin-members-blacklist.harness.js';
import { mapAdminMembersBlacklistListToRag } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist-rag.mapper.js';
import { AdminMembersBlacklistMapper } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';
import { AdminMembersBlacklistValidationException } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-exceptions/admin-members-blacklist.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminMembersBlacklist unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSBLACKLIST_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSBLACKLIST_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersBlacklistHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersBlacklistListToRag(ADMINMEMBERSBLACKLIST_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-blacklist');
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
    const repo = new AdminMembersBlacklistRepository(new AdminMembersBlacklistMapper());
    const service = new AdminMembersBlacklistService(mockDs, repo);

    await assert.rejects(() => service.listEntries(undefined), AdminMembersBlacklistValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listEntries(libraryId, undefined, 'BLACKLISTED', 2, 10, 'Rajput');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });

  it('hydrates branchName, persists pardonReason/pardonDate/pardonedBy on revoke, and restores BLOCKED member status', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const entryId = '33333333-3333-4333-8333-333333333333';
    const memberId = '44444444-4444-4444-8444-444444444444';
    const memberUpdates: Array<{ sql: string; params: unknown[] }> = [];

    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        if (sql.includes('FROM public.admin_blacklist_entries bl')) {
          return [{
            id: entryId,
            library_id: libraryId,
            member_id: memberId,
            branch_id: branchId,
            branch_name: 'Central Branch',
            student_name: 'Vikram Rajput',
            phone: '9876543210',
            reason: 'Gross misconduct',
            category: 'INDISCIPLINE_MISCONDUCT',
            ban_scope: 'BRANCH_SPECIFIC',
            ban_duration: 'TEMPORARY_30_DAYS',
            blacklisted_by: 'Admin',
            blacklisted_on: '2026-04-01',
            previous_seat: 'A-04',
            status: 'BLACKLISTED',
            ban_valid_until: '2026-05-01',
            incident_date: '2026-04-01',
            incident_location: 'Reading Hall A',
            fir_ref_no: null,
            revoked_seat: true,
            revoked_locker: false,
            blocked_biometric: true,
            confiscated_deposit: false,
            incident_notes: null,
            pardon_reason: null,
            pardon_date: null,
            pardoned_by: null,
            created_at: new Date('2026-04-01T10:00:00Z'),
          }];
        }
        if (sql.includes('UPDATE public.admin_blacklist_entries')) {
          return [[{
            id: entryId,
            library_id: libraryId,
            member_id: memberId,
            branch_id: branchId,
            branch_name: 'Central Branch',
            student_name: 'Vikram Rajput',
            phone: '9876543210',
            reason: 'Gross misconduct',
            category: 'INDISCIPLINE_MISCONDUCT',
            ban_scope: 'BRANCH_SPECIFIC',
            ban_duration: 'TEMPORARY_30_DAYS',
            blacklisted_by: 'Admin',
            blacklisted_on: '2026-04-01',
            previous_seat: 'A-04',
            status: 'REVOKED',
            ban_valid_until: '2026-05-01',
            incident_date: '2026-04-01',
            incident_location: 'Reading Hall A',
            fir_ref_no: null,
            revoked_seat: true,
            revoked_locker: false,
            blocked_biometric: true,
            confiscated_deposit: false,
            incident_notes: null,
            pardon_reason: params[3],
            pardon_date: '2026-04-12',
            pardoned_by: params[4],
            created_at: new Date('2026-04-01T10:00:00Z'),
          }], 1];
        }
        if (sql.includes('UPDATE public.admin_members')) {
          memberUpdates.push({ sql, params });
          return [];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;
    const repo = new AdminMembersBlacklistRepository(new AdminMembersBlacklistMapper());
    const service = new AdminMembersBlacklistService(mockDs, repo);

    const listed = await service.listEntries(libraryId, branchId);
    assert.equal(listed.data[0].branchName, 'Central Branch');

    const revoked = await service.revokeEntry(libraryId, entryId, branchId, { pardonReason: 'Written apology submitted' });
    assert.equal(revoked.data.status, 'REVOKED');
    assert.equal(revoked.data.pardonReason, 'Written apology submitted');
    assert.equal(revoked.data.pardonDate, '2026-04-12');
    assert.equal(memberUpdates.length, 1);
    assert.ok(memberUpdates[0].sql.includes("status = 'ACTIVE'"));
  });
});
