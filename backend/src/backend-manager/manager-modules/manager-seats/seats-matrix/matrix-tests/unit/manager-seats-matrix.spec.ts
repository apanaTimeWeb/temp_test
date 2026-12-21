// RESPONSIBILITY: Behavioral unit tests for seats-matrix ownership, enum parity, cross-branch 403, audit/outbox, RAG, and pagination.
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

describe('ManagerSeatsMatrix behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, and empty totalPages=0 pagination', () => {
    assert.equal(Object.keys(MANAGERSEATSMATRIX_8_STATES).length, 8);
    const harness = createManagerSeatsMatrixHarness();
    assert.equal(harness.buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(new ManagerSeatsMatrixValidationException().errorCode, 'MANAGER.SEATS_MATRIX.VALIDATION_FAILED');
    assert.equal(new ManagerSeatsMatrixForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSeatsMatrixConflictException().getStatus(), 409);
    assert.equal(new ManagerSeatsMatrixNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSeatsMatrixDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSeatsMatrixTransactionFailedException().getStatus(), 500);
  });

  it('strips occupant PII and libraryId while preserving RAG envelope', () => {
    const rag = mapManagerSeatsMatrixListToRag({
      success: true,
      data: [{ uuid: SEAT_1, id: 'A-1', student: 'Aarav', studentName: 'Aarav', smartId: 'SM-1', phone: '9999999999', libraryId: LIB_ID, wing: 'AC Hall A' }],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    }) as { format: string; meta: { total: number }; data: Array<{ id: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 1);
    assert.equal(rag.data[0].id, SEAT_1);
    for (const key of ['student', 'studentName', 'smartId', 'phone', 'libraryId']) {
      assert.equal(key in rag.data[0].metadata, false);
    }
    assert.equal(rag.data[0].metadata.wing, 'AC Hall A');
  });

  it('rejects cross-branch access on query/swap/allocate and uses COMPLETED instead of TRANSFERRED', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('IN ($2::uuid, $3::uuid)')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: null }, { id: SEAT_2, branch_id: BR_B, status: 'FREE', shift_id: null }];
        }
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'FREE' }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEM_1, branch_id: BR_A, seat_id: SEAT_2, locker_id: null, shift_id: null }];
        }
        if (sql.includes('FROM public.admin_shifts')) return [];
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_1, seat_code: 'A-1', status: 'OCCUPIED', zone_label: 'Hall A', student_name: 'Riya', student_gender: 'Female', smart_id: 'SM-1', shift_name: null, expiry_date: null, is_expiring: false }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => fn(fakeEm) };
    const service = new ManagerSeatsMatrixService(fakeDs as never, repo);

    await assert.rejects(
      () => service.getSeatMatrix(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSeatsMatrixForbiddenException,
    );
    await assert.rejects(
      () => service.swapSeats(LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2 }, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSeatsMatrixForbiddenException,
    );

    queries.length = 0;
    const allocated = await service.allocateSeat(
      LIB_ID,
      { seatId: SEAT_1, memberId: MEM_1, reason: '<b>Transfer</b>' },
      { actorBranchId: BR_A, actorId: ACTOR_ID, actorRole: 'MANAGER' },
    );
    assert.equal(allocated.statusCode, 200);
    assert.equal(queries.some((q) => q.sql.includes("'TRANSFERRED'")), false);
    assert.equal(queries.some((q) => q.sql.includes("'COMPLETED'::public.manager_seat_allocation_history_status_enum")), true);
    assert.equal(queries.some((q) => q.sql.includes('revision = revision + 1') && q.sql.includes('admin_seats')), true);
    assert.equal(queries.some((q) => q.sql.includes('revision = revision + 1') && q.sql.includes('admin_members')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SEATS_MATRIX_EVENTS.SEAT_ALLOCATED)), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED)), true);
    assert.equal(queries.some((q) => q.sql.includes('CURRENT_DATE')), false);
  });

  it('executes same-branch mutual swap with COMPLETED history close, revision bump, and DTO reason<=120 check', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_seats') && sql.includes('IN ($2::uuid, $3::uuid)')) {
          return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED', shift_id: null }, { id: SEAT_2, branch_id: BR_A, status: 'OCCUPIED', shift_id: null }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEM_1, seat_id: SEAT_1, shift_id: null, locker_id: null }, { id: MEM_2, seat_id: SEAT_2, shift_id: null, locker_id: null }];
        }
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_2, seat_code: 'A-2', status: 'OCCUPIED', zone_label: 'Hall A', student_name: 'Riya', student_gender: 'Female', smart_id: 'SM-1', shift_name: null, expiry_date: null, is_expiring: false }];
        }
        return [];
      },
    };
    const res = await repo.swapSeats(fakeEm as never, LIB_ID, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2, reason: 'Mutual swap' }, BR_A, { actorId: ACTOR_ID });
    assert.equal(res.uuid, SEAT_2);
    assert.equal(queries.some((q) => q.sql.includes("'TRANSFERRED'")), false);
    assert.equal(queries.some((q) => q.sql.includes("'COMPLETED'::public.manager_seat_allocation_history_status_enum")), true);
    assert.equal(queries.some((q) => q.sql.includes('UPDATE public.admin_seats SET revision = revision + 1')), true);

    const tooLongAlloc = plainToInstance(AllocateManagerSeatDto, { seatId: SEAT_1, memberId: MEM_1, reason: 'x'.repeat(121) });
    const tooLongSwap = plainToInstance(SwapManagerMatrixSeatsDto, { sourceSeatId: SEAT_1, targetSeatId: SEAT_2, reason: 'y'.repeat(121) });
    assert.ok((await validate(tooLongAlloc)).length > 0);
    assert.ok((await validate(tooLongSwap)).length > 0);
  });

  it('returns empty pagination metadata with totalPages=0 from service getSeatMatrix', async () => {
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    };
    const service = new ManagerSeatsMatrixService({ isInitialized: true, manager: fakeEm } as never, repo);
    const res = await service.getSeatMatrix(LIB_ID, { branchId: BR_A }, { actorBranchId: BR_A });
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.totalPages, 0);
    assert.equal(res.data.length, 0);
  });

  it('unwraps TypeORM [rows, count] tuple in releaseSeat so outbox receives member UUID instead of undefined', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSeatsMatrixRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_seats') && sql.includes('FOR UPDATE')) return [{ id: SEAT_1, branch_id: BR_A, status: 'OCCUPIED' }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('UPDATE public.admin_members') && sql.includes('RETURNING id')) return [[{ id: MEM_1 }], 1];
        if (sql.includes('SELECT') && sql.includes('s.seat_code')) {
          return [{ uuid: SEAT_1, seat_code: 'A-1', status: 'FREE', zone_label: 'Hall A', student_name: null, student_gender: null, smart_id: null, shift_name: null, expiry_date: null, is_expiring: false }];
        }
        return [];
      },
    };
    const released = await repo.releaseSeat(fakeEm as never, LIB_ID, SEAT_1, BR_A, { actorId: ACTOR_ID });
    assert.equal(released.status, 'free');
    const outboxCalls = queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outboxCalls.length, 2);
    assert.equal(outboxCalls[0].params[3], SEAT_1);
    assert.equal(outboxCalls[1].params[3], MEM_1);
    assert.ok(String(outboxCalls[0].params[4]).includes('"releasedMemberCount":1'));
  });
});
