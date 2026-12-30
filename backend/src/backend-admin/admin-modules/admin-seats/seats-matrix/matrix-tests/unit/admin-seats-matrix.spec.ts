// RESPONSIBILITY: Unit specification for admin-seats-matrix covering 8 states, RAG PII, locks, enum casts, allocation, audit/outbox, and PG error mapping.

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSEATSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/fixtures/admin-seats-matrix-8states.fixture.js';
import { createAdminSeatsMatrixHarness } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/harness/admin-seats-matrix.harness.js';
import { mapAdminSeatsMatrixListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix-rag.mapper.js';
import {
  formatMatrixDateOnly,
  isValidMatrixCalendarDate,
  mapMatrixCellRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix.mapper.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';
import {
  AdminSeatsMatrixConflictException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixUnauthorizedException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SEAT_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const SHIFT_ID = '55555555-5555-4555-8555-555555555555';
const LOCKER_ID = '66666666-6666-4666-8666-666666666666';

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminSeatsMatrix unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINSEATSMATRIX_8_STATES).length, 8);
    assert.equal(ADMINSEATSMATRIX_8_STATES.empty.total, 0);
    const meta = createAdminSeatsMatrixHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII in RAG projection and preserves envelope', () => {
    const rag = mapAdminSeatsMatrixListToRag({
      success: true,
      data: [{
        id: 's-1',
        seatCode: 'A-01',
        studentName: 'Riya',
        memberCode: 'M1',
        phone: '9999999999',
        address: 'Hidden',
        dob: '2000-01-01',
        branchName: 'Main Branch',
        documents: [],
        nested: { branch_name: 'Secret Branch', student_name: 'Hidden', ok: true },
      }],
    }) as { format: string; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].source, 'admin-seats-matrix');
    for (const k of ['studentName', 'memberCode', 'phone', 'address', 'dob', 'branchName', 'documents']) {
      assert.equal(k in rag.data[0].metadata, false);
    }
    const nested = rag.data[0].metadata.nested as Record<string, unknown>;
    assert.equal('branch_name' in nested, false);
    assert.equal('student_name' in nested, false);
    assert.equal(nested.ok, true);
    assert.equal(formatMatrixDateOnly(new Date(2026, 11, 20, 0, 0, 0, 0)), '2026-12-20');
    assert.equal(isValidMatrixCalendarDate('2026-02-29'), false);
    assert.equal(isValidMatrixCalendarDate('2024-02-29'), true);
  });

  it('keeps EN and HI error/message catalogs in 1:1 parity', () => {
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-locales/en/admin-seats-matrix-${kind}.json`, 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-locales/hi/admin-seats-matrix-${kind}.json`, 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
    }
  });

  it('maps occupancyStatus accurately and rejects invalid libraryId/pagination', async () => {
    const soon = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
    const later = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
    const rows = [
      { id: '1', seat_code: 'S1', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'MAINTENANCE', student_name: null, member_code: null, shift_name: null, expiry_date: null },
      { id: '2', seat_code: 'S2', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'OCCUPIED', student_name: 'Riya', member_code: 'M1', shift_name: 'Morning', expiry_date: soon },
      { id: '3', seat_code: 'S3', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'OCCUPIED', student_name: 'Aman', member_code: 'M2', shift_name: 'Morning', expiry_date: later },
      { id: '4', seat_code: 'S4', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'FREE', student_name: null, member_code: null, shift_name: null, expiry_date: null },
    ];
    assert.deepEqual(rows.map((r) => mapMatrixCellRow(r).occupancyStatus), ['maintenance', 'expiring', 'occupied', 'free']);

    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 4 }];
        return rows;
      },
    } as unknown as EntityManager;
    const service = new AdminSeatsMatrixService(makeDs(manager), new AdminSeatsMatrixRepository());
    await assert.rejects(() => service.getMatrix('bad-uuid'), AdminSeatsMatrixValidationException);
    await assert.rejects(() => service.getMatrix(LIB_ID, BRANCH_ID, { page: 0 }), AdminSeatsMatrixValidationException);
    const res = await service.getMatrix(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.meta?.total, 4);
    assert.equal(queries[1].includes("status = 'ACTIVE'::public.admin_members_status_enum"), true);
    assert.equal(queries[1].includes("REGEXP_REPLACE(s.seat_code, '[0-9]+$', '')"), true);
    assert.equal(queries[1].includes('s.seat_code ASC, s.id ASC'), true);
  });

  it('enforces 401, FOR UPDATE lock, active-member conflict, audit, and outbox in updateStatus', async () => {
    let activeMember = true;
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF s')) return [{ id: SEAT_ID, branch_id: BRANCH_ID, seat_code: 'S-01', status: 'OCCUPIED', shift_id: SHIFT_ID }];
        if (sql.includes('SELECT 1 AS found')) return activeMember ? [{ found: 1 }] : [];
        if (sql.startsWith('UPDATE public.admin_seats')) return [{ id: SEAT_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminSeatsMatrixService(makeDs(manager), new AdminSeatsMatrixRepository());

    await assert.rejects(() => service.updateStatus(LIB_ID, SEAT_ID, { status: 'FREE' }), AdminSeatsMatrixUnauthorizedException);
    await assert.rejects(() => service.updateStatus(LIB_ID, SEAT_ID, { status: 'FREE' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsMatrixConflictException);

    activeMember = false;
    const ok = await service.updateStatus(LIB_ID, SEAT_ID, { status: 'MAINTENANCE' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(ok.data.status, 'MAINTENANCE');
    assert.equal(queries.some((q) => q.sql.includes('FOR UPDATE OF s')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SEATS_MATRIX.STATUS_UPDATED' && q.params[5] === 1), true);
  });

  it('allocates atomically with FREE locker claim, tenant-tz dates, vacate, shift update, createSeat, and PG error mapping', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF s')) return [{ id: SEAT_ID, branch_id: BRANCH_ID, seat_code: 'S-01', status: 'FREE', shift_id: null }];
        if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Morning', startTime: '06:00', endTime: '12:00' }];
        if (sql.includes('FROM public.admin_membership_plans')) return [{ id: '77777777-7777-4777-8777-777777777777', name: 'Monthly', durationDays: 30 }];
        if (sql.includes('FROM public.admin_lockers')) return [{ id: LOCKER_ID, lockerCode: 'L-01' }];
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.startsWith('INSERT INTO public.admin_seats')) return [{ id: SEAT_ID, library_id: LIB_ID, branch_id: BRANCH_ID, seat_code: 'S-99', zone_label: 'Z1', status: 'FREE' }];
        if (sql.startsWith('UPDATE public.admin_lockers') || sql.startsWith('UPDATE public.admin_seats')) return [{ id: SEAT_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminSeatsMatrixService(makeDs(manager), new AdminSeatsMatrixRepository());

    await assert.rejects(() => service.allocateSeat(LIB_ID, SEAT_ID, { studentName: 'Riya' }), AdminSeatsMatrixUnauthorizedException);
    await assert.rejects(() => service.allocateSeat(LIB_ID, SEAT_ID, { studentName: 'Riya', expiryDate: '2026-02-29' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsMatrixValidationException);

    const opts = await service.getOptions(LIB_ID, BRANCH_ID);
    assert.equal(opts.data.lockers[0]?.lockerCode, 'L-01');

    const alloc = await service.allocateSeat(LIB_ID, SEAT_ID, { studentName: 'Riya', shiftName: 'Morning', planName: 'Monthly', lockerCode: 'L-01' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(alloc.data.status, 'OCCUPIED');
    assert.equal(queries.some((q) => q.sql.includes("admin_lockers_status_enum") && q.sql.includes('allotted_member_id IS NULL')), true);
    assert.equal(queries.some((q) => q.sql.includes("'DUE'::public.admin_members_fee_status_enum")), true);
    assert.equal(queries.some((q) => q.sql.includes("'PENDING'::public.admin_members_fee_status_enum")), false);

    const shiftRes = await service.updateSeatShift(LIB_ID, SEAT_ID, { shiftName: 'Morning', shiftId: SHIFT_ID }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(shiftRes.data.shiftId, SHIFT_ID);

    const vac = await service.vacateSeat(LIB_ID, SEAT_ID, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(vac.data.status, 'FREE');

    const created = await service.createSeat(LIB_ID, { branchId: BRANCH_ID, seatCode: 's-99', zoneLabel: 'Z1' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(created.data.seatCode, 'S-99');

    for (const evt of ['ADMIN.SEATS_MATRIX.SEAT_ALLOCATED', 'ADMIN.SEATS_MATRIX.SHIFT_UPDATED', 'ADMIN.SEATS_MATRIX.SEAT_VACATED', 'ADMIN.SEATS_MATRIX.SEAT_CREATED']) {
      assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === evt), true, `Missing ${evt}`);
    }

    const dupSvc = new AdminSeatsMatrixService(makeDs({ query: async () => { throw { driverError: { code: '23505' } }; } } as unknown as EntityManager), new AdminSeatsMatrixRepository());
    await assert.rejects(() => dupSvc.getMatrix(LIB_ID), AdminSeatsMatrixConflictException);

    const missingSvc = new AdminSeatsMatrixService(makeDs({ query: async () => [] } as unknown as EntityManager), new AdminSeatsMatrixRepository());
    await assert.rejects(() => missingSvc.vacateSeat(LIB_ID, SEAT_ID, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsMatrixNotFoundException);
  });

  it('matches branch_applicability by branch UUID or branch name in getOptions', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_membership_plans')) return [{ id: '77777777-7777-4777-8777-777777777777', name: 'Lahartara Plan', durationDays: 30 }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminSeatsMatrixService(makeDs(manager), new AdminSeatsMatrixRepository());
    const opts = await service.getOptions(LIB_ID, BRANCH_ID);
    assert.equal(opts.data.plans[0]?.name, 'Lahartara Plan');
    const planQuery = queries.find((q) => q.sql.includes('FROM public.admin_membership_plans'));
    assert.ok(planQuery);
    assert.equal(planQuery.sql.includes("IN ('ALL', 'ALL BRANCHES')"), true);
    assert.equal(planQuery.sql.includes("unnest(string_to_array(mp.branch_applicability, ','))"), true);
    assert.equal(planQuery.sql.includes('LOWER(BTRIM(tok)) = LOWER(BTRIM($2))'), true);
    assert.equal(planQuery.sql.includes('FROM public.branches b'), true);
    assert.equal(planQuery.sql.includes('BTRIM(b.name)'), true);
    assert.equal(planQuery.sql.includes('LOWER(BTRIM(tok)) = LOWER(BTRIM(b.name))'), true);
    assert.equal(planQuery.sql.includes('ILIKE'), false);
    assert.deepEqual(planQuery.params, [LIB_ID, BRANCH_ID]);
  });

  it('rejects blacklisted phone or member with 409 and records/closes manager_seat_allocation_history', async () => {
    const blockedQueries: Array<{ sql: string; params: unknown[] }> = [];
    const blockedManager = {
      query: async (sql: string, params: unknown[] = []) => {
        blockedQueries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF s')) return [{ id: SEAT_ID, branch_id: BRANCH_ID, seat_code: 'S-01', status: 'FREE', shift_id: null }];
        if (sql.includes('FROM public.admin_blacklist_entries')) return [{ id: '99999999-9999-4999-8999-999999999999' }];
        return [];
      },
    } as unknown as EntityManager;
    const blockedService = new AdminSeatsMatrixService(makeDs(blockedManager), new AdminSeatsMatrixRepository());
    await assert.rejects(
      () => blockedService.allocateSeat(LIB_ID, SEAT_ID, { studentName: 'Blocked Student', phone: '9876543210' }, BRANCH_ID, { actorId: ACTOR_ID }),
      AdminSeatsMatrixConflictException,
    );
    const blQuery = blockedQueries.find((q) => q.sql.includes('FROM public.admin_blacklist_entries'));
    assert.ok(blQuery);
    assert.equal(blQuery.sql.includes("status::text = 'BLACKLISTED'"), true);
    assert.equal(blQuery.sql.includes("ban_scope::text = 'NETWORK_WIDE'"), true);
    assert.equal(blQuery.sql.includes('ban_valid_until IS NULL OR ban_valid_until >='), true);
    assert.equal(blockedQueries.some((q) => q.sql.startsWith('INSERT INTO public.admin_members')), false);

    const existingMemberId = '88888888-8888-4888-8888-888888888888';
    const oldSeatId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const histQueries: Array<{ sql: string; params: unknown[] }> = [];
    const histManager = {
      query: async (sql: string, params: unknown[] = []) => {
        histQueries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF s')) return [{ id: SEAT_ID, branch_id: BRANCH_ID, seat_code: 'S-02', status: 'FREE', shift_id: null }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: existingMemberId, status: 'ACTIVE', phone: '9998887776', seat_id: oldSeatId, shift_id: SHIFT_ID, locker_id: null }];
        }
        if (sql.startsWith('UPDATE public.admin_seats')) return [{ id: SEAT_ID, branch_id: BRANCH_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const histService = new AdminSeatsMatrixService(makeDs(histManager), new AdminSeatsMatrixRepository());
    await histService.allocateSeat(LIB_ID, SEAT_ID, { studentName: 'Riya', smartId: 'MEM-01' }, BRANCH_ID, { actorId: ACTOR_ID });
    const closeOnMove = histQueries.find((q) => q.sql.includes('UPDATE public.manager_seat_allocation_history') && q.sql.includes('member_id = $3::uuid'));
    assert.ok(closeOnMove);
    assert.equal(closeOnMove.sql.includes("status = 'RELEASED'::public.manager_seat_allocation_history_status_enum"), true);
    assert.equal(closeOnMove.sql.includes('occupied_till = GREATEST(occupied_from,'), true);
    assert.equal(closeOnMove.sql.includes('duration_days = GREATEST(0,'), true);
    const insertHist = histQueries.find((q) => q.sql.includes('INSERT INTO public.manager_seat_allocation_history'));
    assert.ok(insertHist);
    assert.equal(insertHist.params[4], existingMemberId);
    assert.equal(insertHist.params[9], 'Seat Swap');
    assert.equal(histQueries.some((q) => q.sql.includes('INSERT INTO public.admin_payments')), false);

    await histService.vacateSeat(LIB_ID, SEAT_ID, BRANCH_ID, { actorId: ACTOR_ID });
    const closeOnVacate = histQueries.find((q) => q.sql.includes('UPDATE public.manager_seat_allocation_history') && q.sql.includes('seat_id = $3::uuid'));
    assert.ok(closeOnVacate);
    assert.equal(closeOnVacate.sql.includes("status = 'RELEASED'::public.manager_seat_allocation_history_status_enum"), true);
    assert.equal(closeOnVacate.sql.includes('occupied_till = GREATEST(occupied_from,'), true);
    assert.equal(closeOnVacate.sql.includes('duration_days = GREATEST(0,'), true);
  });
});
