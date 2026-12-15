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

  it('strips extended PII (parentPhone, address, dob, documents) in RAG projection', () => {
    const rag = mapAdminMembersDirectoryListToRag([
      { id: 'mem-rag-1', name: 'Aarav', email: 'a@test.com', phone: '9999999999', parentPhone: '8888888888', address: 'Secret Street', dob: '2000-01-01', documents: [{ type: 'Aadhaar' }] },
    ]) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('parentPhone' in rag[0].metadata, false);
    assert.equal('address' in rag[0].metadata, false);
    assert.equal('dob' in rag[0].metadata, false);
    assert.equal('documents' in rag[0].metadata, false);
  });

  it('persists member fee waiver in transaction, adjusts due_fee_minor, and returns waivers in ledger', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const memberId = '33333333-3333-4333-8333-333333333333';
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const memberRow = {
      id: memberId,
      library_id: libraryId,
      branch_id: branchId,
      branch_name: 'Main Campus',
      master_user_id: null,
      member_code: 'MEM-1001',
      name: 'Riya',
      email: 'riya@example.com',
      phone: '9876543210',
      plan_id: null,
      plan_name: 'Monthly Pro',
      shift_id: null,
      shift_name: 'Morning',
      seat_id: null,
      seat_number: 'S-01',
      locker_id: null,
      locker_number: 'L-02',
      enquiry_id: null,
      category: 'Monthly Pro',
      department: 'Science',
      status: 'ACTIVE',
      fee_status: 'DUE',
      join_date: '2026-12-01',
      expiry_date: '2026-12-31',
      total_paid_minor: '100000',
      due_fee_minor: '50000',
      currency: 'INR',
      consecutive_absent_days: 0,
      documents: [{ type: 'ID', number: '1234', fileName: 'id.pdf' }],
      created_at: '2026-12-01T00:00:00.000Z',
    };
    const mockTxManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_members m')) return [memberRow];
        if (sql.includes('INSERT INTO public.admin_member_waivers')) {
          return [{ id: '44444444-4444-4444-8444-444444444444', receipt_number: 'WAV-2026-1234', granted_date: '2026-12-15', category: 'EWS_ASSISTANCE', amount_minor: '50000', currency: 'INR', reason: 'EWS approved', status: 'APPROVED' }];
        }
        if (sql.includes('FROM public.admin_member_waivers')) {
          return [{ id: '44444444-4444-4444-8444-444444444444', receipt_number: 'WAV-2026-1234', granted_date: '2026-12-15', category: 'EWS_ASSISTANCE', amount_minor: '50000', currency: 'INR', reason: 'EWS approved', status: 'APPROVED' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: mockTxManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockTxManager),
    } as unknown as DataSource;
    const repo = new AdminMembersDirectoryRepository(new AdminMembersDirectoryMapper());
    const service = new AdminMembersDirectoryService(mockDs, repo);

    const waiverRes = await service.grantWaiver(libraryId, memberId, {
      category: 'EWS_ASSISTANCE',
      amountMinor: 50000,
      reason: 'EWS approved',
    });
    assert.equal(waiverRes.data.receiptNumber, 'WAV-2026-1234');
    assert.equal(queries.some((q) => q.sql.includes('UPDATE public.admin_members') && q.sql.includes('due_fee_minor = GREATEST(0')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.ledger_entries')), true);

    const ledgerRes = await service.getMemberLedger(libraryId, memberId);
    assert.equal(ledgerRes.data.waivers?.length, 1);
    assert.equal(ledgerRes.data.waivers?.[0]?.amountMinor, '50000');

    const mapped = new AdminMembersDirectoryMapper().toDomain(memberRow);
    assert.equal(mapped.branchName, 'Main Campus');
    assert.equal(mapped.planName, 'Monthly Pro');
    assert.equal(mapped.seatNumber, 'S-01');
    assert.equal(mapped.documents?.length, 1);
  });
});
