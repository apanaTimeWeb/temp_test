// RESPONSIBILITY: Unit specification for admin-members-enquiries covering 8 states, RAG PII, locks, audit/outbox, enum cast, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Logger } from '@nestjs/common';

import { ADMINMEMBERSENQUIRIES_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-tests/fixtures/admin-members-enquiries-8states.fixture.js';
import { createAdminMembersEnquiriesHarness } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-tests/harness/admin-members-enquiries.harness.js';
import { mapAdminMembersEnquiriesListToRag } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries-rag.mapper.js';
import {
  AdminMembersEnquiriesMapper,
  escapeEnquiryLikePattern,
  formatEnquiryDateOnly,
  isValidEnquiryCalendarDate,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';
import {
  AdminMembersEnquiriesConflictException,
  AdminMembersEnquiriesNotFoundException,
  AdminMembersEnquiriesUnauthorizedException,
  AdminMembersEnquiriesValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ENQUIRY_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';

const baseRow = {
  id: ENQUIRY_ID,
  library_id: LIB_ID,
  branch_id: BRANCH_ID,
  branch_name: 'Central Hall',
  name: 'Rohan',
  phone: '9876543210',
  preferred_shift: 'Morning',
  source: 'Walk-in',
  handled_by: 'Vikram',
  status: 'NEW',
  lost_reason: null,
  notes: 'Interested',
  enquiry_date: '2026-12-10',
  converted_member_id: null,
  latest_follow_up_date: '2026-12-15',
  created_at: '2026-12-10T00:00:00.000Z',
};

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminMembersEnquiries unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINMEMBERSENQUIRIES_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSENQUIRIES_8_STATES.empty.total, 0);
    const meta = createAdminMembersEnquiriesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII (incl. nested & snake_case tenant/branch/staff keys) in RAG projection and preserves envelope', () => {
    const rag = mapAdminMembersEnquiriesListToRag({
      success: true,
      data: [{
        id: 'enq-1', name: 'Rohan', email: 'r@test.com', phone: '9876543210',
        address: 'Secret Lane', dob: '2000-01-01', documents: [],
        branchName: 'Central', tenant_id: 't-1', lost_reason: 'Price', handled_by: 'Vikram',
        meta: { by_staff_name: 'Vikram', source: 'Walk-in' },
      }],
    }) as { format: string; data: Array<{ source: string; title: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].source, 'admin-members-enquiries');
    assert.equal(rag.data[0].title, 'enq-1');
    for (const k of ['name', 'email', 'phone', 'address', 'dob', 'documents', 'branchName', 'tenant_id', 'lost_reason', 'handled_by']) {
      assert.equal(k in rag.data[0].metadata, false, `Expected ${k} to be stripped`);
    }
    const meta = rag.data[0].metadata.meta as Record<string, unknown>;
    assert.equal('by_staff_name' in meta, false);
    assert.equal(meta.source, 'Walk-in');
  });

  it('formats local-midnight Date safely, validates calendar dates, and escapes LIKE wildcards', () => {
    assert.equal(formatEnquiryDateOnly(new Date(2026, 11, 20, 0, 0, 0, 0)), '2026-12-20');
    assert.equal(formatEnquiryDateOnly('2026-12-20T18:30:00.000Z'), '2026-12-20');
    assert.equal(isValidEnquiryCalendarDate('2024-02-29'), true);
    assert.equal(isValidEnquiryCalendarDate('2026-02-29'), false);
    assert.equal(escapeEnquiryLikePattern('Rohan%_\\1'), 'Rohan\\%\\_\\\\1');
  });

  it('fails closed on missing libraryId and uses ESCAPE + deterministic sort in listEnquiries', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [baseRow];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersEnquiriesService(makeDs(manager), new AdminMembersEnquiriesRepository());

    await assert.rejects(() => service.listEnquiries(undefined), AdminMembersEnquiriesValidationException);
    const res = await service.listEnquiries(LIB_ID, undefined, 'NEW', 2, 10, 'Rohan%_1');
    assert.equal(res.meta?.total, 2);
    assert.equal(queries[0].sql.includes("ESCAPE '\\'"), true);
    assert.equal(queries[0].params.includes('%Rohan\\%\\_1%'), true);
    assert.equal(queries[1].sql.includes('ORDER BY e.created_at DESC, e.id DESC'), true);
  });

  it('enforces 401 actor, branch check, calendar date, tenant-tz default, audit, and outbox in createEnquiry', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.startsWith('INSERT INTO public.admin_enquiries')) return [baseRow];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersEnquiriesService(makeDs(manager), new AdminMembersEnquiriesRepository());

    await assert.rejects(() => service.createEnquiry(LIB_ID, {}), AdminMembersEnquiriesUnauthorizedException);
    await assert.rejects(
      () => service.createEnquiry(LIB_ID, { branchId: BRANCH_ID, name: 'Rohan', phone: 'abcdefg' }, { actorId: ACTOR_ID }),
      AdminMembersEnquiriesValidationException,
    );
    await assert.rejects(
      () => service.createEnquiry(LIB_ID, { branchId: BRANCH_ID, name: 'Rohan', phone: '123456' }, { actorId: ACTOR_ID }),
      AdminMembersEnquiriesValidationException,
    );
    await assert.rejects(
      () => service.createEnquiry(LIB_ID, { branchId: BRANCH_ID, name: 'Rohan', phone: '9876543210', enquiryDate: '2026-02-29' }, { actorId: ACTOR_ID }),
      AdminMembersEnquiriesValidationException,
    );

    const created = await service.createEnquiry(LIB_ID, { branchId: BRANCH_ID, name: 'Rohan', phone: '98765 43210' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(created.data.id, ENQUIRY_ID);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.admin_enquiries') && q.sql.includes('$11::text') && q.params[10] === 'Asia/Kolkata'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'MEMBER.ENQUIRY.CREATED' && q.params[5] === 'admin_enquiry'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'MEMBER.ENQUIRY.CREATED' && q.params[5] === 1), true);
  });

  it('enforces 401, FOR UPDATE lock, convertedMemberId check, audit, and outbox in updateStatus and addFollowUp', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF e')) return [baseRow];
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID }];
        if (sql.startsWith('UPDATE public.admin_enquiries')) return [{ ...baseRow, status: 'CONVERTED', converted_member_id: MEMBER_ID }];
        if (sql.startsWith('INSERT INTO public.admin_enquiry_follow_ups')) {
          return [{ id: '66666666-6666-4666-8666-666666666666', enquiry_id: ENQUIRY_ID, follow_up_date: '2026-12-16', remark: 'Called back', by_staff_name: 'Vikram', created_at: '2026-12-15T10:00:00.000Z' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersEnquiriesService(makeDs(manager), new AdminMembersEnquiriesRepository());

    await assert.rejects(() => service.updateStatus(LIB_ID, ENQUIRY_ID, { status: 'FOLLOW_UP' }), AdminMembersEnquiriesUnauthorizedException);
    await assert.rejects(() => service.addFollowUp(LIB_ID, ENQUIRY_ID, { followUpDate: '2026-12-16', remark: 'Called back', byStaff: 'Vikram' }), AdminMembersEnquiriesUnauthorizedException);

    const updated = await service.updateStatus(LIB_ID, ENQUIRY_ID, { status: 'CONVERTED', convertedMemberId: MEMBER_ID }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(updated.data.status, 'CONVERTED');
    assert.equal(updated.data.convertedMemberId, MEMBER_ID);

    const fu = await service.addFollowUp(LIB_ID, ENQUIRY_ID, { followUpDate: '2026-12-16', remark: 'Called back', byStaff: 'Vikram' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(fu.data.byStaff, 'Vikram');

    assert.equal(queries.filter((q) => q.sql.includes('FOR UPDATE OF e')).length, 2);
    assert.equal(queries.some((q) => q.sql.includes("CASE WHEN $3::varchar = 'LOST'")), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'MEMBER.ENQUIRY.STATUS_UPDATED'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'MEMBER.ENQUIRY.FOLLOW_UP_ADDED'), true);
    assert.equal(new AdminMembersEnquiriesMapper().toDomain(baseRow).branchName, 'Central Hall');

    // Cross-tenant convertedMemberId rejected with 404
    const missingMemberSvc = new AdminMembersEnquiriesService(
      makeDs({
        query: async (sql: string) => (sql.includes('FOR UPDATE OF e') ? [baseRow] : []),
      } as unknown as EntityManager),
      new AdminMembersEnquiriesRepository(),
    );
    await assert.rejects(
      () => missingMemberSvc.updateStatus(LIB_ID, ENQUIRY_ID, { status: 'CONVERTED', convertedMemberId: MEMBER_ID }, BRANCH_ID, { actorId: ACTOR_ID }),
      AdminMembersEnquiriesNotFoundException,
    );
  });

  it('uses explicit admin_staff_status_enum cast, deterministic tie-breakers, and maps PG error codes', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersEnquiriesService(makeDs(manager), new AdminMembersEnquiriesRepository());

    await service.listStaffOptions(LIB_ID, BRANCH_ID);
    await service.listShiftOptions(LIB_ID, BRANCH_ID);
    assert.equal(queries[0].includes('admin_staff_status_enum'), true);
    assert.equal(queries[0].includes('ORDER BY name ASC, id ASC'), true);
    assert.equal(queries[1].includes('ORDER BY start_time ASC, name ASC, id ASC'), true);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) { logged.push(String(msg)); };
    try {
      const dupSvc = new AdminMembersEnquiriesService(
        makeDs({ query: async () => { throw { code: '23505' }; } } as unknown as EntityManager),
        new AdminMembersEnquiriesRepository(),
      );
      await assert.rejects(() => dupSvc.listStaffOptions(LIB_ID), AdminMembersEnquiriesConflictException);

      const badRefSvc = new AdminMembersEnquiriesService(
        makeDs({ query: async () => { throw { code: '22003' }; } } as unknown as EntityManager),
        new AdminMembersEnquiriesRepository(),
      );
      await assert.rejects(() => badRefSvc.listShiftOptions(LIB_ID), AdminMembersEnquiriesValidationException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.some((m) => m.includes('MEMBERS_ENQUIRIES_DB_ERROR') && m.includes('pgCode=23505')), true);
    assert.equal(logged.some((m) => m.includes('MEMBERS_ENQUIRIES_DB_ERROR') && m.includes('pgCode=22003')), true);
  });

  it('auto-transitions NEW -> FOLLOW_UP inside same tx on addFollowUp without overriding VISITED/CONVERTED/LOST (AD-U16-B11)', async () => {
    const runWithStatus = async (status: string) => {
      const queries: Array<{ sql: string; params: unknown[] }> = [];
      const manager = {
        query: async (sql: string, params: unknown[] = []) => {
          queries.push({ sql, params });
          if (sql.includes('FOR UPDATE OF e')) return [{ ...baseRow, status }];
          if (sql.startsWith('INSERT INTO public.admin_enquiry_follow_ups')) {
            return [{ id: '66666666-6666-4666-8666-666666666666', enquiry_id: ENQUIRY_ID, follow_up_date: '2026-12-16', remark: 'Called', by_staff_name: 'Vikram', created_at: '2026-12-15T10:00:00.000Z' }];
          }
          if (sql.startsWith('UPDATE public.admin_enquiries')) return [{ ...baseRow, status: 'FOLLOW_UP' }];
          return [];
        },
      } as unknown as EntityManager;
      const service = new AdminMembersEnquiriesService(makeDs(manager), new AdminMembersEnquiriesRepository());
      await service.addFollowUp(LIB_ID, ENQUIRY_ID, { followUpDate: '2026-12-16', remark: 'Called', byStaff: 'Vikram' }, BRANCH_ID, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
      return queries;
    };

    const newQueries = await runWithStatus('NEW');
    assert.equal(newQueries.some((q) => q.sql.startsWith('UPDATE public.admin_enquiries') && q.params[2] === 'FOLLOW_UP'), true);
    assert.equal(newQueries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'MEMBER.ENQUIRY.STATUS_UPDATED'), true);
    assert.equal(newQueries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'MEMBER.ENQUIRY.STATUS_UPDATED'), true);
    assert.equal(newQueries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'MEMBER.ENQUIRY.FOLLOW_UP_ADDED'), true);

    for (const laterActive of ['FOLLOW_UP', 'VISITED']) {
      const qs = await runWithStatus(laterActive);
      assert.equal(qs.some((q) => q.sql.startsWith('UPDATE public.admin_enquiries')), false, `Must not override ${laterActive}`);
    }
    for (const terminal of ['CONVERTED', 'LOST']) {
      await assert.rejects(() => runWithStatus(terminal), AdminMembersEnquiriesValidationException);
    }
  });
});
