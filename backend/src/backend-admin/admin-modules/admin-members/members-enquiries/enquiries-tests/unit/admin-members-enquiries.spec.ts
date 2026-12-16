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

  it('hydrates branchName and latestFollowUpDate and clears stale lostReason on status recovery', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const enquiryId = '33333333-3333-4333-8333-333333333333';
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const baseRow = {
      id: enquiryId,
      library_id: libraryId,
      branch_id: branchId,
      branch_name: 'Central Hall',
      name: 'Rohan',
      phone: '9876543210',
      preferred_shift: 'Morning',
      source: 'Walk-in',
      handled_by: 'Vikram',
      status: 'FOLLOW_UP',
      lost_reason: null,
      notes: 'Interested',
      enquiry_date: '2026-12-10',
      converted_member_id: null,
      latest_follow_up_date: '2026-12-15',
      created_at: '2026-12-10T00:00:00.000Z',
    };
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('UPDATE public.admin_enquiries')) return [baseRow];
        if (sql.includes('INSERT INTO public.admin_enquiry_follow_ups')) {
          return [{ id: '44444444-4444-4444-8444-444444444444', enquiry_id: enquiryId, follow_up_date: '2026-12-16', remark: 'Called back', by_staff_name: 'Vikram', created_at: '2026-12-15T10:00:00.000Z' }];
        }
        if (sql.includes('FROM public.admin_enquiry_follow_ups')) return [];
        if (sql.includes('FROM public.admin_enquiries e')) return [baseRow];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;
    const repo = new AdminMembersEnquiriesRepository(new AdminMembersEnquiriesMapper());
    const service = new AdminMembersEnquiriesService(mockDs, repo);

    const updated = await service.updateStatus(libraryId, enquiryId, { status: 'FOLLOW_UP' });
    assert.equal(updated.data.status, 'FOLLOW_UP');
    assert.equal(updated.data.lostReason, null);
    assert.equal(queries.some((q) => q.sql.includes("CASE WHEN $3 = 'LOST'")), true);

    const fu = await service.addFollowUp(libraryId, enquiryId, { followUpDate: '2026-12-16', remark: 'Called back', byStaff: 'Vikram' });
    assert.equal(fu.data.byStaff, 'Vikram');

    const mapped = new AdminMembersEnquiriesMapper().toDomain(baseRow);
    assert.equal(mapped.branchName, 'Central Hall');
    assert.equal(mapped.latestFollowUpDate, '2026-12-15');
  });
});
