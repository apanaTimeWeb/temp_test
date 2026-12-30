// RESPONSIBILITY: Unit specification covering 8 states, actor auth, qualified SQL, row locking, bulk skip, policy, audit, outbox, and RAG redaction.
// FLOW: node --test -> admin-lockers-matrix.spec.ts -> service/repo/mapper assertions

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINLOCKERSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/fixtures/admin-lockers-matrix-8states.fixture.js';
import { createAdminLockersMatrixHarness } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/harness/admin-lockers-matrix.harness.js';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { escapeLockerLikePattern, formatLockerDateOnly, isValidLockerCalendarDate } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import { AdminLockersMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';
import {
  AdminLockersMatrixConflictException,
  AdminLockersMatrixNotFoundException,
  AdminLockersMatrixTransactionFailedException,
  AdminLockersMatrixUnauthorizedException,
  AdminLockersMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const LOCKER_ID = '33333333-3333-4333-8333-333333333333';
const MEMBER_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';
const POLICY_ID = '66666666-6666-4666-8666-666666666666';

function sampleLocker(overrides: Record<string, unknown> = {}) {
  return {
    id: LOCKER_ID, library_id: LIB_ID, branch_id: BRANCH_ID, branch_name: 'Central Library',
    locker_code: 'L-05', status: 'FREE', allotted_by_staff_id: null, allotted_by_manager: null,
    allotted_member_id: null, student_name: null, smart_id: null, student_phone: null,
    allotted_date: null, expiry_date: null, key_number: null, seat_number: null,
    lost_key_reported: false, lost_key_fine_minor: '0',
    ...overrides,
  };
}

function makeDs(queryFn: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
}

describe('AdminLockersMatrix unit suite', () => {
  it('provides 8 canonical states, pagination harness, local date formatting, calendar check, and LIKE escaping', () => {
    assert.equal(Object.keys(ADMINLOCKERSMATRIX_8_STATES).length, 8);
    assert.equal(createAdminLockersMatrixHarness().buildMeta(50, 2, 25).totalPages, 2);
    assert.equal(formatLockerDateOnly(new Date(2026, 11, 16, 0, 0, 0)), '2026-12-16');
    assert.equal(isValidLockerCalendarDate('2026-02-28'), true);
    assert.equal(isValidLockerCalendarDate('2026-02-29'), false);
    assert.equal(escapeLockerLikePattern('L-1%_\\'), 'L-1\\%\\_\\\\');
  });

  it('strips PII keys including studentName, studentPhone, smartId, allottedByManager, allottedByStaffId, and snake_case variants in RAG', () => {
    const rag = mapAdminLockersMatrixListToRag([
      {
        id: LOCKER_ID, lockerCode: 'L-05', studentName: 'Ananya Roy', studentPhone: '999',
        smartId: 'SL-1', smart_id: 'SL-2', allottedByManager: 'Desk', allotted_by_manager: 'Desk2',
        allottedByStaffId: ACTOR_ID, allotted_by_staff_id: ACTOR_ID, branchName: 'Main', branch_name: 'Main2', email: 'a@b.c',
      },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-lockers-matrix');
    for (const k of ['email', 'studentName', 'studentPhone', 'smartId', 'smart_id', 'allottedByManager', 'allotted_by_manager', 'allottedByStaffId', 'allotted_by_staff_id', 'branchName', 'branch_name']) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('lists with ESCAPE backslash and deterministic id tiebreaker', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '1' }];
      return [sampleLocker({ student_name: 'Ananya Roy', smart_id: 'SL-505', student_phone: '9876543210' })];
    });
    const service = new AdminLockersMatrixService(ds, new AdminLockersMatrixRepository());
    await assert.rejects(() => service.listLockers(undefined), AdminLockersMatrixValidationException);

    const res = await service.listLockers(LIB_ID, BRANCH_ID, 'FREE', 1, 50, '50%_key');
    assert.equal(res.meta?.total, 1);
    assert.equal(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes("REGEXP_REPLACE(l.locker_code, '[0-9]+$', '')") && c.sql.includes('l.locker_code ASC, l.id ASC')), true);
    assert.equal(calls.some((c) => c.params.includes('%50\\%\\_key%')), true);
  });

  it('enforces 401 actor auth, checks branch, writes qualified RETURNING, audit, and outbox on create', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FROM public.branches WHERE')) return [{ id: BRANCH_ID }];
      if (sql.includes('INSERT INTO public.admin_lockers')) return [[sampleLocker({ locker_code: 'L-99' })], 1];
      return [];
    });
    const service = new AdminLockersMatrixService(ds, new AdminLockersMatrixRepository());
    await assert.rejects(() => service.createLocker(LIB_ID, { branchId: BRANCH_ID, lockerCode: 'L-99' }), AdminLockersMatrixUnauthorizedException);

    const created = await service.createLocker(LIB_ID, { branchId: BRANCH_ID, lockerCode: 'l-99' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(created.statusCode, 201);
    assert.equal(calls.some((c) => c.sql.includes('public.admin_lockers.library_id')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('ADMIN.LOCKERS_MATRIX.CREATED') && c.params[5] === 1), true);
  });

  it('locks row FOR UPDATE, prevents duplicate active locker (409), validates date order, stamps staffId, and clears on FREE', async () => {
    let scenario: 'missing' | 'occupied' | 'free' | 'dupMember' = 'missing';
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE OF l')) {
        if (scenario === 'missing') return [];
        if (scenario === 'occupied') return [sampleLocker({ status: 'OCCUPIED' })];
        return [sampleLocker({ status: 'FREE' })];
      }
      if (sql.includes('FROM public.admin_members') && !sql.includes('UPDATE public.admin_lockers')) return [{ id: MEMBER_ID }];
      if (sql.includes('allotted_member_id = $3::uuid')) return scenario === 'dupMember' ? [{ id: '99999999-9999-4999-8999-999999999999' }] : [];
      if (sql.includes('UPDATE public.admin_lockers')) return [[sampleLocker({ status: String(params[2]), allotted_by_staff_id: params[13], allotted_member_id: params[3] })], 1];
      return [];
    });
    const service = new AdminLockersMatrixService(ds, new AdminLockersMatrixRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.updateLocker(LIB_ID, LOCKER_ID, { status: 'FREE' }, BRANCH_ID, undefined), AdminLockersMatrixUnauthorizedException);
    await assert.rejects(() => service.updateLocker(LIB_ID, LOCKER_ID, { status: 'OCCUPIED', allottedDate: '2026-05-10', expiryDate: '2026-05-01' }, BRANCH_ID, actor), AdminLockersMatrixValidationException);
    await assert.rejects(() => service.updateLocker(LIB_ID, LOCKER_ID, { status: 'FREE' }, BRANCH_ID, actor), AdminLockersMatrixNotFoundException);
    scenario = 'occupied';
    await assert.rejects(() => service.updateLocker(LIB_ID, LOCKER_ID, { status: 'OCCUPIED', allottedMemberId: MEMBER_ID }, BRANCH_ID, actor), AdminLockersMatrixConflictException);
    scenario = 'dupMember';
    await assert.rejects(() => service.updateLocker(LIB_ID, LOCKER_ID, { status: 'OCCUPIED', allottedMemberId: MEMBER_ID }, BRANCH_ID, actor), AdminLockersMatrixConflictException);

    scenario = 'free';
    const allotted = await service.updateLocker(LIB_ID, LOCKER_ID, { status: 'OCCUPIED', allottedMemberId: MEMBER_ID }, BRANCH_ID, actor);
    assert.equal(allotted.data.allottedByStaffId, ACTOR_ID);
    const vacated = await service.updateLocker(LIB_ID, LOCKER_ID, { status: 'FREE' }, BRANCH_ID, actor);
    assert.equal(vacated.data.status, 'FREE');
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('ADMIN.LOCKERS_MATRIX.UPDATED')), true);
  });

  it('bulk generates lockers skipping existing codes, upserts policy with audit/outbox, and maps PG error codes', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FROM public.branches') && !sql.includes('INSERT INTO public.admin_lockers')) return [{ id: BRANCH_ID }];
      if (sql.includes('locker_code) = ANY') || sql.includes('locker_code = ANY')) return [{ locker_code: 'L-02' }];
      if (sql.includes('INSERT INTO public.admin_lockers')) {
        const rows = [];
        for (let i = 3; i < params.length; i += 2) rows.push(sampleLocker({ id: String(params[i]), locker_code: String(params[i + 1]) }));
        return [rows, rows.length];
      }
      if (sql.includes('UPDATE public.admin_locker_policies')) return [[], 0];
      if (sql.includes('INSERT INTO public.admin_locker_policies')) {
        return [[{ id: POLICY_ID, library_id: LIB_ID, branch_id: BRANCH_ID, monthly_rent_minor: '35000', security_deposit_minor: '75000', lost_key_fee_minor: '20000', late_fee_per_day_minor: '3000', currency: 'INR', updated_at: new Date('2026-04-10T10:00:00Z') }], 1];
      }
      return [];
    });
    const service = new AdminLockersMatrixService(ds, new AdminLockersMatrixRepository(), new AdminLockersMatrixBulkWriteRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.bulkCreateLockers(LIB_ID, { branchId: BRANCH_ID, prefix: 'L-', startNumber: 10, endNumber: 5 }, actor), AdminLockersMatrixValidationException);
    const bulk = await service.bulkCreateLockers(LIB_ID, { branchId: BRANCH_ID, prefix: 'L-', startNumber: 1, endNumber: 3 }, actor);
    assert.equal(bulk.data.totalCreated, 2);
    assert.deepEqual(bulk.data.skippedCodes, ['L-02']);

    const policy = await service.upsertPolicy(LIB_ID, { branchId: BRANCH_ID, monthlyRentMinor: 35000, securityDepositMinor: 75000, lostKeyFeeMinor: 20000, lateFeePerDayMinor: 3000, currency: 'INR' }, BRANCH_ID, actor);
    assert.equal(policy.data.monthlyRentMinor, '35000');
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('ADMIN.LOCKERS_MATRIX.POLICY_UPDATED')), true);

    const repo = new AdminLockersMatrixRepository();
    await assert.rejects(() => new AdminLockersMatrixService(makeDs(async () => { throw { code: '23505' }; }), repo).listLockers(LIB_ID), AdminLockersMatrixConflictException);
    await assert.rejects(() => new AdminLockersMatrixService(makeDs(async () => { throw { code: '22P02' }; }), repo).listLockers(LIB_ID), AdminLockersMatrixValidationException);
    const otherService = new AdminLockersMatrixService(makeDs(async () => { throw new Error('boom-secret-detail'); }), repo);
    const logged: string[] = [];
    const logger = (otherService as unknown as { logger: { error: (msg: string) => void } }).logger;
    const origError = logger.error;
    logger.error = (msg: string) => { logged.push(msg); };
    try {
      await assert.rejects(() => otherService.listLockers(LIB_ID), AdminLockersMatrixTransactionFailedException);
    } finally {
      logger.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0], /LOCKERS_MATRIX_DB_ERROR name=Error pgCode=none/);
    assert.equal(logged[0].includes('boom-secret-detail'), false);
  });

  it('returns read-only member preview with masked phone, shift name, and ESCAPE LIKE scoping', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      return [{ id: MEMBER_ID, name: 'Ananya Roy', smart_id: 'SL-505', phone: '9876543210', shift_name: 'Morning' }];
    });
    const service = new AdminLockersMatrixService(ds, new AdminLockersMatrixRepository());
    const res = await service.previewMembers(LIB_ID, BRANCH_ID, 'Ananya%_');
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.data, [{ id: MEMBER_ID, name: 'Ananya Roy', smartId: 'SL-505', phoneMasked: '98****3210', shiftName: 'Morning' }]);
    assert.equal(calls[0]?.sql.includes("ESCAPE '\\'"), true);
    assert.equal(calls[0]?.params.includes('%Ananya\\%\\_%'), true);
    assert.equal(calls[0]?.params.includes(BRANCH_ID), true);
  });
});
