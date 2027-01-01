// RESPONSIBILITY: Unit specification for admin-members-directory covering 8 states, RAG PII, locks, waivers, ledger error propagation, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Logger } from '@nestjs/common';

import { ADMINMEMBERSDIRECTORY_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/fixtures/admin-members-directory-8states.fixture.js';
import { createAdminMembersDirectoryHarness } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/harness/admin-members-directory.harness.js';
import { mapAdminMembersDirectoryListToRag } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory-rag.mapper.js';
import {
  AdminMembersDirectoryMapper,
  escapeMemberLikePattern,
  formatMemberDateOnly,
  isValidMemberCalendarDate,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';
import { AdminMembersDirectoryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory.service.js';
import {
  AdminMembersDirectoryConflictException,
  AdminMembersDirectoryNotFoundException,
  AdminMembersDirectoryTransactionFailedException,
  AdminMembersDirectoryUnauthorizedException,
  AdminMembersDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

const ALLOW_QUOTA = { assertCanCreate: async () => undefined } as unknown as CoreQuotaPolicyService;

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const SEAT_ID = '55555555-5555-4555-8555-555555555555';
const LOCKER_ID = '66666666-6666-4666-8666-666666666666';
const ENQUIRY_ID = '77777777-7777-4777-8777-777777777777';

const sampleMemberRow = {
  id: MEMBER_ID,
  library_id: LIB_ID,
  branch_id: BRANCH_ID,
  branch_name: 'Main Campus',
  master_user_id: null,
  member_code: 'MEM-AB12CD',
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

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminMembersDirectory unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINMEMBERSDIRECTORY_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSDIRECTORY_8_STATES.empty.total, 0);
    const meta = createAdminMembersDirectoryHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII including name, nested keys, snake_case tenant/branch, and masterUserId in RAG projection', () => {
    const rag = mapAdminMembersDirectoryListToRag([
      {
        id: 'mem-rag-1', name: 'Aarav', email: 'a@test.com', phone: '9999999999',
        parentPhone: '8888888888', parent_phone: '7777777777', parent_email: 'p@test.com',
        address: 'Secret Street', dob: '2000-01-01', libraryId: LIB_ID, branch_id: BRANCH_ID,
        branchName: 'Main', photo_url: 'https://x/y.png',
        masterUserId: ACTOR_ID, documents: [{ type: 'Aadhaar' }],
        nested: { student_name: 'Aarav', branch_name: 'Main', safeTag: 'ok' },
      },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-members-directory');
    assert.equal(rag[0].title, 'admin-members-directory-0');
    for (const k of ['name', 'email', 'phone', 'parentPhone', 'parent_phone', 'parent_email', 'address', 'dob', 'libraryId', 'branch_id', 'branchName', 'photo_url', 'masterUserId', 'documents']) {
      assert.equal(k in rag[0].metadata, false, `Expected ${k} to be stripped`);
    }
    const nested = rag[0].metadata.nested as Record<string, unknown>;
    assert.equal('student_name' in nested, false);
    assert.equal('branch_name' in nested, false);
    assert.equal(nested.safeTag, 'ok');
  });

  it('formats local-midnight Date safely, validates calendar dates, and escapes LIKE wildcards', () => {
    const localMidnight = new Date(2026, 11, 20, 0, 0, 0, 0);
    assert.equal(formatMemberDateOnly(localMidnight), '2026-12-20');
    assert.equal(formatMemberDateOnly('2026-12-20T18:30:00.000Z'), '2026-12-20');
    assert.equal(isValidMemberCalendarDate('2024-02-29'), true);
    assert.equal(isValidMemberCalendarDate('2026-02-29'), false);
    assert.equal(escapeMemberLikePattern('50%_off\\test'), '50\\%\\_off\\\\test');
  });

  it('fails closed on missing libraryId and uses ESCAPE + deterministic sort in listMembers', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '6' }];
        return [sampleMemberRow];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);

    await assert.rejects(() => service.listMembers(undefined), AdminMembersDirectoryValidationException);
    const res = await service.listMembers(LIB_ID, undefined, 'ACTIVE', 2, 10, '50%_off');
    assert.equal(res.meta?.total, 6);
    assert.equal(queries[0].sql.includes("ESCAPE '\\'"), true);
    assert.equal(queries[0].sql.includes('admin_members_status_enum'), true);
    assert.equal(queries[0].params.includes('%50\\%\\_off%'), true);
    assert.equal(queries[1].sql.includes('ORDER BY m.created_at DESC, m.id DESC'), true);
    assert.equal(queries[1].sql.includes('m.join_date::text AS join_date'), true);
    assert.equal(queries[1].sql.includes('m.expiry_date::text AS expiry_date'), true);
  });

  it('enforces 401 actor, branch check, date order, resource enum claims, balanced ledger, audit, and outbox in createMember', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.startsWith('INSERT INTO public.admin_members')) return [{ ...sampleMemberRow, member_code: String(params[3]) }];
        if (sql.startsWith('UPDATE public.admin_seats')) return [{ id: SEAT_ID }];
        if (sql.startsWith('UPDATE public.admin_lockers')) return [{ id: LOCKER_ID }];
        if (sql.startsWith('UPDATE public.admin_enquiries')) return [{ id: ENQUIRY_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);

    await assert.rejects(() => service.createMember(LIB_ID, {}), AdminMembersDirectoryUnauthorizedException);
    await assert.rejects(
      () => service.createMember(LIB_ID, {
        branchId: BRANCH_ID, name: 'Riya', email: 'riya@example.com', phone: '9876543210',
        joinDate: '2026-12-20', expiryDate: '2026-12-10',
      }, { actorId: ACTOR_ID }),
      AdminMembersDirectoryValidationException,
    );

    const res = await service.createMember(LIB_ID, {
      branchId: BRANCH_ID, name: 'Riya', email: 'RIYA@example.com', phone: '98765 43210',
      seatId: SEAT_ID, lockerId: LOCKER_ID, enquiryId: ENQUIRY_ID,
      joinDate: '2026-12-01', expiryDate: '2026-12-31', totalPaidMinor: 100000, dueFeeMinor: 50000,
    }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });

    assert.match(res.data.memberCode ?? '', /^MEM-[0-9A-F]{6}$/);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.admin_seats') && q.sql.includes('admin_seats_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.manager_seat_allocation_history') && q.sql.includes("'ACTIVE'::public.manager_seat_allocation_history_status_enum")), true);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.admin_lockers') && q.sql.includes('admin_lockers_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.admin_enquiries')), true);
    assert.equal(queries.filter((q) => q.sql.startsWith('INSERT INTO public.ledger_entries')).length, 2);
    assert.equal(queries.some((q) => q.sql.includes('manager_member_subscriptions') && q.sql.includes('revision')), false);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_DIRECTORY.CREATED' && q.params[5] === 1), true);
  });

  it('enforces 401, FOR UPDATE lock, join/expiry guard, audit, and outbox in updateMember and deleteMember', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF m')) return [sampleMemberRow];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ branch_id: BRANCH_ID, seat_id: SEAT_ID, locker_id: LOCKER_ID, shift_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', plan_id: null, expiry_date: '2026-12-31' }];
        if (sql.startsWith('UPDATE public.admin_seats')) return [{ id: '99999999-9999-4999-8999-999999999999' }];
        if (sql.startsWith('UPDATE public.admin_members')) return [{ ...sampleMemberRow, status: 'SUSPENDED' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);

    await assert.rejects(() => service.updateMember(LIB_ID, MEMBER_ID, { status: 'SUSPENDED' }), AdminMembersDirectoryUnauthorizedException);
    await assert.rejects(() => service.deleteMember(LIB_ID, MEMBER_ID), AdminMembersDirectoryUnauthorizedException);
    await assert.rejects(
      () => service.updateMember(LIB_ID, MEMBER_ID, { expiryDate: '2026-11-30' }, BRANCH_ID, { actorId: ACTOR_ID }),
      AdminMembersDirectoryValidationException,
    );

    const upd = await service.updateMember(LIB_ID, MEMBER_ID, { status: 'SUSPENDED', seatId: '99999999-9999-4999-8999-999999999999' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(upd.data.status, 'SUSPENDED');
    const memberUpdSql = queries.find((q) => q.sql.startsWith('UPDATE public.admin_members'))?.sql ?? '';
    assert.match(memberUpdSql, /status_changed_at\s*=\s*CASE WHEN status IS DISTINCT FROM COALESCE\(\$9::public\.admin_members_status_enum, status\) THEN clock_timestamp\(\) ELSE status_changed_at END/);
    assert.equal(queries.filter((q) => q.sql.startsWith('UPDATE public.admin_seats')).length, 2);
    const seatHistInsert = queries.find((q) => q.sql.startsWith('INSERT INTO public.manager_seat_allocation_history'));
    assert.ok(seatHistInsert);
    assert.equal(seatHistInsert.params[1], LIB_ID);
    assert.equal(seatHistInsert.params[5], 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    assert.ok(seatHistInsert.sql.includes('GREATEST(1, COALESCE('));
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.manager_member_subscriptions') && q.params[6] === 'SUSPENDED'), true);
    await service.updateMember(LIB_ID, MEMBER_ID, { status: 'BLOCKED', expiryDate: '2027-01-31' }, BRANCH_ID, { actorId: ACTOR_ID });
    const blockedSync = queries.filter((q) => q.sql.startsWith('UPDATE public.manager_member_subscriptions')).at(-1);
    assert.equal(blockedSync?.params[5], '2027-01-31');
    assert.equal(blockedSync?.params[6], 'SUSPENDED');
    const del = await service.deleteMember(LIB_ID, MEMBER_ID, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(del.data.deleted, true);
    assert.ok(queries.filter((q) => q.sql.startsWith('UPDATE public.manager_seat_allocation_history') && q.sql.includes("'RELEASED'")).length >= 2);
    assert.equal(queries.filter((q) => q.sql.includes('FOR UPDATE OF m')).length, 4);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_DIRECTORY.UPDATED'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_DIRECTORY.DELETED'), true);

    const missingService = new AdminMembersDirectoryService(
      makeDs({ query: async () => [] } as unknown as EntityManager),
      new AdminMembersDirectoryRepository(),
      ALLOW_QUOTA,
    );
    await assert.rejects(
      () => missingService.deleteMember(LIB_ID, MEMBER_ID, undefined, { actorId: ACTOR_ID }),
      AdminMembersDirectoryNotFoundException,
    );

    const heldQueries: string[] = [];
    const heldService = new AdminMembersDirectoryService(
      makeDs({
        query: async (sql: string) => {
          heldQueries.push(sql);
          if (sql.includes('FOR UPDATE OF m')) return [sampleMemberRow];
          if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ seat_id: SEAT_ID }];
          if (sql.includes('FROM public.admin_security_deposits')) return [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }];
          return [];
        },
      } as unknown as EntityManager),
      new AdminMembersDirectoryRepository(),
      ALLOW_QUOTA,
    );
    await assert.rejects(
      () => heldService.deleteMember(LIB_ID, MEMBER_ID, BRANCH_ID, { actorId: ACTOR_ID }),
      (e: unknown) => e instanceof AdminMembersDirectoryConflictException && /security deposit/i.test(e.message),
    );
    assert.ok(heldQueries.some((q) => q.includes('public.admin_security_deposits') && q.includes("status::text = 'HELD'") && q.includes('FOR UPDATE')));
  });

  it('persists waiver with FOR UPDATE, WAV-YYYY-HEX8, GREATEST(0), balanced ledger, audit, and outbox', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF m')) return [sampleMemberRow];
        if (sql.includes('SELECT due_fee_minor::text')) return [{ due_fee_minor: '100000' }];
        if (sql.startsWith('INSERT INTO public.admin_member_waivers')) {
          return [{ id: '88888888-8888-4888-8888-888888888888', receipt_number: String(params[4]), granted_date: '2026-12-20', category: 'EWS_ASSISTANCE', amount_minor: '50000', currency: 'INR', reason: 'EWS approved', status: 'APPROVED' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);

    await assert.rejects(
      () => service.grantWaiver(LIB_ID, MEMBER_ID, { category: 'EWS_ASSISTANCE', amountMinor: 50000, reason: 'EWS approved' }),
      AdminMembersDirectoryUnauthorizedException,
    );
    const waiverRes = await service.grantWaiver(
      LIB_ID, MEMBER_ID, { category: 'EWS_ASSISTANCE', amountMinor: 50000, reason: 'EWS approved' }, BRANCH_ID, { actorId: ACTOR_ID },
    );
    await assert.rejects(
      () => service.grantWaiver(LIB_ID, MEMBER_ID, { category: 'EWS_ASSISTANCE', amountMinor: 200000, reason: 'Too high' }, BRANCH_ID, { actorId: ACTOR_ID }),
      (e: unknown) => e instanceof AdminMembersDirectoryValidationException && /due balance/i.test(e.message),
    );
    assert.match(waiverRes.data.receiptNumber, /^WAV-\d{4}-[0-9A-F]{8}$/);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.admin_members') && q.sql.includes('GREATEST(0')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.manager_member_subscriptions') && q.sql.includes('discount_minor = discount_minor + $4::bigint') && q.params[3] === '50000'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.ledger_entries')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED'), true);
    assert.equal(new AdminMembersDirectoryMapper().toDomain(sampleMemberRow).branchName, 'Main Campus');
  });

  it('propagates DB errors from getMemberLedger instead of swallowing to empty arrays and maps PG codes', async () => {
    const failingLedgerManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_members m')) return [sampleMemberRow];
        if (sql.includes('FROM public.admin_payments')) throw new Error('boom payments db down');
        return [];
      },
    } as unknown as EntityManager;
    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) { logged.push(String(msg)); };
    try {
      const failingLedgerSvc = new AdminMembersDirectoryService(makeDs(failingLedgerManager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);
      await assert.rejects(() => failingLedgerSvc.getMemberLedger(LIB_ID, MEMBER_ID), AdminMembersDirectoryTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.some((m) => m.includes('MEMBERS_DIRECTORY_DB_ERROR name=Error pgCode=none')), true);
    assert.equal(logged.some((m) => m.includes('boom payments')), false);

    const dupSvc = new AdminMembersDirectoryService(
      makeDs({
        query: async (sql: string) => {
          if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
          throw { code: '23505' };
        },
      } as unknown as EntityManager),
      new AdminMembersDirectoryRepository(),
      ALLOW_QUOTA,
    );
    await assert.rejects(
      () => dupSvc.createMember(LIB_ID, {
        branchId: BRANCH_ID, name: 'Dup', email: 'dup@example.com', phone: '9876543210',
        joinDate: '2026-12-01', expiryDate: '2026-12-31',
      }, { actorId: ACTOR_ID }),
      AdminMembersDirectoryConflictException,
    );

    const badNumSvc = new AdminMembersDirectoryService(
      makeDs({ query: async () => { throw { code: '22003' }; } } as unknown as EntityManager),
      new AdminMembersDirectoryRepository(),
      ALLOW_QUOTA,
    );
    await assert.rejects(() => badNumSvc.listOptions(LIB_ID, BRANCH_ID), AdminMembersDirectoryValidationException);
  });

  it('queries form options in parallel with explicit enum casts', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);
    const res = await service.listOptions(LIB_ID, BRANCH_ID);
    assert.deepEqual(res.data, { plans: [], shifts: [], seats: [], lockers: [] });
    assert.equal(queries.length, 4);
    assert.equal(queries.some((q) => q.includes('admin_membership_plans_status_enum')), true);
    assert.equal(queries.some((q) => q.includes('admin_seats_status_enum')), true);
    assert.equal(queries.some((q) => q.includes('admin_lockers_status_enum')), true);
  });

  it('includes currently assigned seat/locker when listOptions receives includeMemberId and preserves seat/locker when omitted on update', async () => {
    const optQueries: Array<{ sql: string; params: unknown[] }> = [];
    const optManager = {
      query: async (sql: string, params: unknown[] = []) => {
        optQueries.push({ sql, params });
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(optManager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);
    await assert.rejects(() => service.listOptions(LIB_ID, BRANCH_ID, 'not-a-uuid'), AdminMembersDirectoryValidationException);
    await service.listOptions(LIB_ID, BRANCH_ID, MEMBER_ID);
    const seatSql = optQueries.find((q) => q.sql.includes('FROM public.admin_seats'));
    const lockerSql = optQueries.find((q) => q.sql.includes('FROM public.admin_lockers'));
    assert.ok(seatSql?.sql.includes('SELECT m.seat_id FROM public.admin_members m'));
    assert.equal(seatSql?.params[2], MEMBER_ID);
    assert.ok(lockerSql?.sql.includes('SELECT m.locker_id FROM public.admin_members m'));
    assert.equal(lockerSql?.params[2], MEMBER_ID);

    const updQueries: Array<{ sql: string; params: unknown[] }> = [];
    const updManager = {
      query: async (sql: string, params: unknown[] = []) => {
        updQueries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF m')) return [sampleMemberRow];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ branch_id: BRANCH_ID, seat_id: SEAT_ID, locker_id: LOCKER_ID, shift_id: null, plan_id: null, expiry_date: '2026-12-31' }];
        }
        if (sql.startsWith('UPDATE public.admin_members')) return [{ ...sampleMemberRow, seat_id: SEAT_ID, locker_id: LOCKER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const updService = new AdminMembersDirectoryService(makeDs(updManager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);
    await updService.updateMember(LIB_ID, MEMBER_ID, { name: 'Riya Renamed', phone: '9876543211' }, BRANCH_ID, { actorId: ACTOR_ID });
    const updCall = updQueries.find((q) => q.sql.startsWith('UPDATE public.admin_members'));
    assert.ok(updCall);
    assert.equal(updCall.params[14], false);
    assert.equal(updCall.params[15], false);
    assert.equal(updQueries.some((q) => q.sql.startsWith('UPDATE public.admin_seats')), false);
    assert.equal(updQueries.some((q) => q.sql.startsWith('UPDATE public.admin_lockers')), false);
  });

  it('selects and maps nullable historical payment snapshot columns in getMemberLedger', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM public.admin_members m')) return [sampleMemberRow];
        if (sql.includes('FROM public.admin_payments p')) {
          return [
            {
              id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              receipt_number: 'REC-2026-0001',
              payment_date: '2026-04-10',
              amount_minor: '150000',
              late_fee_minor: '0',
              currency: 'INR',
              mode: 'UPI',
              txn_id: 'UTR1',
              status: 'PAID',
              remark: null,
              plan_name: 'Old Plan',
              shift_name: 'Morning',
              period_start: '2026-04-01',
              period_end: '2026-04-30',
            },
            {
              id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              receipt_number: 'REC-2026-0002',
              payment_date: '2026-03-10',
              amount_minor: '100000',
              late_fee_minor: '0',
              currency: 'INR',
              mode: 'CASH',
              txn_id: null,
              status: 'PAID',
              remark: null,
            },
          ];
        }
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminMembersDirectoryService(makeDs(manager), new AdminMembersDirectoryRepository(), ALLOW_QUOTA);
    const ledger = await service.getMemberLedger(LIB_ID, MEMBER_ID);
    const paySql = queries.find((q) => q.includes('FROM public.admin_payments p')) ?? '';
    assert.match(paySql, /p\.payment_date::text\s+AS\s+payment_date/);
    assert.match(paySql, /p\.plan_name\s+AS\s+plan_name/);
    assert.match(paySql, /p\.shift_name\s+AS\s+shift_name/);
    assert.match(paySql, /p\.period_start::text\s+AS\s+period_start/);
    assert.match(paySql, /p\.period_end::text\s+AS\s+period_end/);
    assert.equal(ledger.data.payments[0]?.planName, 'Old Plan');
    assert.equal(ledger.data.payments[0]?.shiftName, 'Morning');
    assert.equal(ledger.data.payments[0]?.periodStart, '2026-04-01');
    assert.equal(ledger.data.payments[0]?.periodEnd, '2026-04-30');
    assert.equal(ledger.data.payments[1]?.planName, null);
    assert.equal(ledger.data.payments[1]?.shiftName, null);
    assert.equal(ledger.data.payments[1]?.periodStart, null);
    assert.equal(ledger.data.payments[1]?.periodEnd, null);
  });
});
