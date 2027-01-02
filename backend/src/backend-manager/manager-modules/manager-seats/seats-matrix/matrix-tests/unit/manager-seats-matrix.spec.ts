// RESPONSIBILITY: Behavioral unit tests for seats-matrix security, guards, concurrency, shift/swap, and parity.
// FLOW: node/tsx test runner -> manager-seats-matrix.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { MANAGER_SEATS_MATRIX_EVENTS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import { AllocateManagerSeatDto, SwapManagerMatrixSeatsDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixDatabaseUnavailableException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixTransactionFailedException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { mapManagerSeatsMatrixListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix-rag.mapper.js';
import { ManagerSeatsMatrixMapper } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix.mapper.js';
import { resolveBranchShiftForAllocation } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base-sql.helper.js';
import { ManagerSeatsMatrixRepository } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix.repository.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';
import { MANAGERSEATSMATRIX_8_STATES } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/fixtures/manager-seats-matrix-8states.fixture.js';
import { createManagerSeatsMatrixHarness } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/harness/manager-seats-matrix.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const SEAT_1 = '44444444-4444-4444-8444-444444444444';
const SEAT_2 = '55555555-5555-4555-8555-555555555555';
const MEM_1 = '66666666-6666-4666-8666-666666666666';
const MEM_2 = '77777777-7777-4777-8777-777777777777';
const ACTOR_ID = '88888888-8888-4888-8888-888888888888';
const SHIFT_1 = '99999999-9999-4999-8999-999999999999';
const SHIFT_2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const makeQuotaPolicy = (calls?: string[]) => ({
  assertCanCreate: async (input: { resource: string }) => {
    calls?.push(input.resource);
  },
});

describe('ManagerSeatsMatrix behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, broken status parity, and empty totalPages=0 pagination', () => {
    assert.equal(Object.keys(MANAGERSEATSMATRIX_8_STATES).length, 8);
    assert.equal(createManagerSeatsMatrixHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(ManagerSeatsMatrixMapper.mapSeatStatus('BROKEN', false), 'broken');
    assert.equal(ManagerSeatsMatrixMapper.mapSeatStatus('MAINTENANCE', false), 'maintenance');
    assert.equal(ManagerSeatsMatrixMapper.mapSeatStatus('RESERVED', false), 'reserved');
    assert.equal(new ManagerSeatsMatrixValidationException().errorCode, 'MANAGER.SEATS_MATRIX.VALIDATION_FAILED');
    assert.equal(new ManagerSeatsMatrixForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSeatsMatrixConflictException().getStatus(), 409);
    assert.equal(new ManagerSeatsMatrixNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSeatsMatrixDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSeatsMatrixTransactionFailedException().getStatus(), 500);
  });

  it('strips occupant PII, memberId, branchId, and libraryId while preserving RAG envelope', () => {
    const rag = mapManagerSeatsMatrixListToRag({
      success: true,
      data: [{ uuid: SEAT_1, id: 'A-1', student: 'Aarav', studentName: 'Aarav', smartId: 'SM-1', memberId: MEM_1, branchId: BR_A, phone: '9999999999', libraryId: LIB_ID, wing: 'AC Hall A' }],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    }) as { format: string; meta: { total: number }; data: Array<{ id: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 1);
    assert.equal(rag.data[0].id, 'manager-seats-matrix-0');
    for (const key of ['student', 'studentName', 'smartId', 'memberId', 'branchId', 'phone', 'libraryId']) {
      assert.equal(key in rag.data[0].metadata, false);
    }
    assert.equal(rag.data[0].metadata.wing, 'AC Hall A');
  });

  it('rejects cross-branch access, enforces quota on createSeat, and locks previous seat on allocateSeat', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const quotaCalls: string[] = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_blacklist_entries')) return [];
        if (sql.includes('FROM public.admin_seats') && sql.includes('IN ($2::uuid, $3::uuid)')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: null }, { id: SEAT_2, branch_id: BR_B, status: 'FREE', shift_id: null }];
        }
        if (sql.includes('FROM public.admin_seats') && sql.includes('UPPER(seat_code)')) return [];
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) return [{ id: SEAT_1, branch_id: BR_A, status: 'FREE' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEM_1, branch_id: BR_A, seat_id: SEAT_2, locker_id: null, shift_id: SHIFT_1, status: 'ACTIVE', phone: '9876543210', expiry_date: '2099-01-01' }];
        }
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_1, seat_code: 'A-1', status: 'OCCUPIED', zone_label: 'Hall A', socket_available: true, student_name: 'Riya', student_gender: 'Female', smart_id: 'SM-1', shift_name: 'Morning', expiry_date: '2099-01-01', is_expiring: false }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => fn(fakeEm) };
    const service = new ManagerSeatsMatrixService(fakeDs as never, repo, makeQuotaPolicy(quotaCalls) as never);

    await assert.rejects(() => service.getSeatMatrix(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A, actorId: ACTOR_ID }), ManagerSeatsMatrixForbiddenException);
    await assert.rejects(() => service.swapSeats(LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2 }, { actorBranchId: BR_A, actorId: ACTOR_ID }), ManagerSeatsMatrixForbiddenException);

    await service.createSeat(LIB_ID, { seatCode: 'A-1', branchId: BR_A, socketAvailable: true }, { actorBranchId: BR_A, actorId: ACTOR_ID });
    assert.deepEqual(quotaCalls, ['SEATS']);
    assert.equal(queries.some((q) => q.sql.includes('socket_available') && q.params.includes(true)), true);

    queries.length = 0;
    const allocated = await service.allocateSeat(LIB_ID, { seatId: SEAT_1, memberId: MEM_1, reason: '<b>Transfer</b>' }, { actorBranchId: BR_A, actorId: ACTOR_ID, actorRole: 'MANAGER' });
    assert.equal(allocated.statusCode, 200);
    assert.equal(allocated.data.socketAvailable, true);
    assert.equal(queries.some((q) => q.sql.includes('FOR UPDATE') && q.params.includes(SEAT_2)), true);
    const seatLockIds = queries.filter((q) => q.sql.includes('FROM public.admin_seats') && q.sql.includes('FOR UPDATE')).map((q) => String(q.params[1]));
    assert.deepEqual(seatLockIds, [SEAT_1, SEAT_2].sort());
    assert.equal(queries.some((q) => q.sql.includes('NOT EXISTS') && q.sql.includes('shift_id = NULL')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SEATS_MATRIX_EVENTS.SEAT_ALLOCATED)), true);
    assert.equal(queries.some((q) => q.sql.includes('CURRENT_DATE')), false);
  });

  it('blocks BLOCKED/blacklisted/expired members on allocateSeat and rejects wildcard shiftName lookup', async () => {
    const repo = new ManagerSeatsMatrixRepository();
    const makeEm = (member: Record<string, unknown>, blacklisted = false, subState?: { hasAny: boolean; hasActive: boolean }) => ({
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) return [{ id: SEAT_1, branch_id: BR_A, status: 'FREE' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [member];
        if (sql.includes('FROM public.admin_blacklist_entries')) return blacklisted ? [{ id: 'bl-1' }] : [];
        if (sql.includes('FROM public.manager_member_subscriptions')) return subState ? [subState] : [];
        return [];
      },
    });
    await assert.rejects(() => repo.allocateSeat(makeEm({ id: MEM_1, branch_id: BR_A, status: 'BLOCKED', seat_id: null, locker_id: null, shift_id: null }) as never, LIB_ID, { seatId: SEAT_1, memberId: MEM_1 }, BR_A, {}), ManagerSeatsMatrixConflictException);
    await assert.rejects(() => repo.allocateSeat(makeEm({ id: MEM_1, branch_id: BR_A, status: 'ACTIVE', seat_id: null, locker_id: null, shift_id: null }, true) as never, LIB_ID, { seatId: SEAT_1, memberId: MEM_1 }, BR_A, {}), ManagerSeatsMatrixConflictException);
    await assert.rejects(() => repo.allocateSeat(makeEm({ id: MEM_1, branch_id: BR_A, status: 'ACTIVE', expiry_date: '2020-01-01', seat_id: null, locker_id: null, shift_id: null }) as never, LIB_ID, { seatId: SEAT_1, memberId: MEM_1 }, BR_A, {}), ManagerSeatsMatrixConflictException);
    await assert.rejects(() => repo.allocateSeat(makeEm({ id: MEM_1, branch_id: BR_A, status: 'ACTIVE', expiry_date: '2099-01-01', seat_id: null, locker_id: null, shift_id: null }, false, { hasAny: true, hasActive: false }) as never, LIB_ID, { seatId: SEAT_1, memberId: MEM_1 }, BR_A, {}), ManagerSeatsMatrixConflictException);

    const shiftQueries: string[] = [];
    await assert.rejects(
      () => resolveBranchShiftForAllocation({ query: async (sql: string) => { shiftQueries.push(sql); return []; } } as never, LIB_ID, BR_A, undefined, null, '%'),
      ManagerSeatsMatrixNotFoundException,
    );
    assert.equal(shiftQueries.some((s) => s.includes('LIKE')), false);
    assert.equal(shiftQueries.some((s) => s.includes('LOWER(name) = LOWER($3)')), true);
  });

  it('executes shift-aware mutual swap, rejects BROKEN/multi-occupant/non-ACTIVE conflicts, and checks DTO bounds', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('IN ($2::uuid, $3::uuid)')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: SHIFT_1 }, { id: SEAT_2, branch_id: BR_A, status: 'OCCUPIED', shift_id: SHIFT_2 }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [
            { id: MEM_1, seat_id: SEAT_1, shift_id: SHIFT_1, locker_id: null, status: 'ACTIVE', expiry_date: '2026-12-31' },
            { id: MEM_2, seat_id: SEAT_2, shift_id: SHIFT_2, locker_id: null, status: 'ACTIVE', expiry_date: '2027-01-15' },
          ];
        }
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_2, seat_code: 'A-2', status: 'OCCUPIED', zone_label: 'Hall A', student_name: 'Riya', student_gender: 'Female', smart_id: 'SM-1', shift_name: 'Morning', expiry_date: '2026-12-31', is_expiring: false }];
        }
        return [];
      },
    };
    const res = await repo.swapSeats(fakeEm as never, LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2, reason: 'Mutual swap' }, BR_A, { actorId: ACTOR_ID });
    assert.equal(res.uuid, SEAT_2);
    assert.equal(queries.some((q) => q.sql.includes('SET shift_id = $4::uuid') && q.params[2] === SEAT_1 && q.params[3] === SHIFT_2), true);
    assert.equal(queries.some((q) => q.sql.includes('SET shift_id = $4::uuid') && q.params[2] === SEAT_2 && q.params[3] === SHIFT_1), true);
    assert.equal(queries.some((q) => q.sql.includes('VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30')), false);

    await assert.rejects(
      () => repo.swapSeats({ query: async (sql: string) => (sql.includes('FROM public.admin_seats') ? [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: SHIFT_1 }, { id: SEAT_2, branch_id: BR_A, status: 'BROKEN', shift_id: null }] : []) } as never, LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2 }, BR_A, {}),
      ManagerSeatsMatrixConflictException,
    );
    await assert.rejects(
      () => repo.swapSeats({ query: async (sql: string) => (sql.includes('FROM public.admin_seats') ? [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: SHIFT_1 }, { id: SEAT_2, branch_id: BR_A, status: 'OCCUPIED', shift_id: SHIFT_2 }] : sql.includes('FROM public.admin_members') ? [{ id: MEM_1, seat_id: SEAT_1, status: 'ACTIVE' }, { id: MEM_2, seat_id: SEAT_1, status: 'ACTIVE' }] : []) } as never, LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2 }, BR_A, {}),
      ManagerSeatsMatrixConflictException,
    );

    const tooLongAlloc = plainToInstance(AllocateManagerSeatDto, { seatId: SEAT_1, memberId: MEM_1, reason: 'x'.repeat(121) });
    const tooLongSwap = plainToInstance(SwapManagerMatrixSeatsDto, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2, reason: 'y'.repeat(121) });
    assert.ok((await validate(tooLongAlloc)).length > 0);
    assert.ok((await validate(tooLongSwap)).length > 0);
  });

  it('clears shift_id on releaseSeat, blocks occupied->FREE in updateSeat, escapes candidate LIKE, and unwraps tuples', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED' }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('UPDATE public.admin_members') && sql.includes('RETURNING id')) return [[{ id: MEM_1 }], 1];
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_1, seat_code: 'A-1', status: 'FREE', zone_label: 'Hall A', student_name: null, student_gender: null, smart_id: null, shift_name: null, expiry_date: null, is_expiring: false }];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    };
    const released = await repo.releaseSeat(fakeEm as never, LIB_ID, SEAT_1, BR_A, { actorId: ACTOR_ID });
    assert.equal(released.status, 'free');
    assert.equal(queries.some((q) => q.sql.includes('shift_id = NULL') && q.sql.includes('admin_seats')), true);
    const outboxCalls = queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outboxCalls.length, 2);
    assert.equal(outboxCalls[1].params[3], MEM_1);

    await assert.rejects(
      () => repo.updateSeat(fakeEm as never, LIB_ID, SEAT_1, { status: 'FREE' }, BR_A, {}),
      ManagerSeatsMatrixConflictException,
    );

    queries.length = 0;
    await repo.listCandidatesPaged(fakeEm as never, LIB_ID, BR_A, { search: '100%_a' });
    assert.equal(queries.some((q) => q.sql.includes("ESCAPE '\\'") && q.params.includes('%100\\%\\_a%')), true);
  });

  it('blocks allocateSeat when incoming member additional_shift_ids collides with existing occupant', async () => {
    const repo = new ManagerSeatsMatrixRepository();
    const SHIFT_3 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const fakeEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_blacklist_entries')) return [];
        if (sql.includes('FROM public.manager_member_subscriptions')) return [{ hasAny: false, hasActive: false }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED' }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEM_1, branch_id: BR_A, seat_id: null, locker_id: null, shift_id: SHIFT_1, extra_ids: [SHIFT_2], status: 'ACTIVE', phone: '9876543210', expiry_date: '2099-01-01' }];
        }
        if (sql.includes('FROM public.admin_members m') && sql.includes('m.seat_id = $3::uuid')) {
          return [{ id: MEM_2, shift_id: SHIFT_2, extra_ids: [], shift_name: 'Afternoon', start_time: '12:00', end_time: '18:00' }];
        }
        if (sql.includes('FROM public.admin_shifts')) {
          return [
            { id: SHIFT_1, branch_id: BR_A, active: true, name: 'Morning', start_time: '06:00', end_time: '12:00' },
            { id: SHIFT_2, branch_id: BR_A, active: true, name: 'Afternoon', start_time: '12:00', end_time: '18:00' },
            { id: SHIFT_3, branch_id: BR_A, active: true, name: 'Evening', start_time: '18:00', end_time: '22:00' },
          ];
        }
        return [];
      },
    };
    await assert.rejects(
      () => repo.allocateSeat(fakeEm as never, LIB_ID, { seatId: SEAT_1, memberId: MEM_1, shiftId: SHIFT_1 }, BR_A, {}),
      ManagerSeatsMatrixConflictException,
    );
    const mapped = ManagerSeatsMatrixMapper.toAllocationRow({
      id: MEM_1, student_name: 'Riya', smart_id: 'SM-1', seat_no: 'A-1', shift_name: '', locker_no: null,
      valid_from: '2026-01-01', valid_till: '2026-12-31', days_left: 100, member_status: 'ACTIVE',
    });
    assert.equal(mapped.customSlots, '');
    assert.equal(mapped.lockerNo, '');
  });
});
