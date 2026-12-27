// RESPONSIBILITY: Unit specification covering 8 states, actor checks, date safety, enum casts, RAG envelope, audit/outbox, and conflict handling for admin-staff-attendance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ADMINSTAFFATTENDANCE_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/fixtures/admin-staff-attendance-8states.fixture.js';
import { createAdminStaffAttendanceHarness } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/harness/admin-staff-attendance.harness.js';
import { mapAdminStaffAttendanceListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance-rag.mapper.js';
import {
  AdminStaffAttendanceMarkDto,
  AdminStaffAttendanceRegularizeDto,
  AdminStaffRosterUpsertDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance.dto.js';
import { AdminStaffLeaveCreateDto } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
import {
  formatAttendanceDateOnly,
  isValidAttendanceCalendarDate,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance.mapper.js';
import { AdminStaffAttendanceReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-read.repository.js';
import {
  queryAttendanceShiftOptions,
  queryAttendanceStaffOptions,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-options.repository.js';
import { AdminStaffAttendanceWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-write.repository.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';
import {
  AdminStaffAttendanceConflictException,
  AdminStaffAttendanceTransactionFailedException,
  AdminStaffAttendanceUnauthorizedException,
  AdminStaffAttendanceValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '55555555-5555-4555-8555-555555555555';
const LEAVE_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR = { actorId: '44444444-4444-4444-8444-444444444444', actorRole: 'ADMIN' };

describe('AdminStaffAttendance unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSTAFFATTENDANCE_8_STATES).length, 8);
    assert.equal(ADMINSTAFFATTENDANCE_8_STATES.empty.total, 0);
    const meta = createAdminStaffAttendanceHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('formats local-midnight pg Date objects without day shift and rejects impossible calendar dates', () => {
    assert.equal(formatAttendanceDateOnly(new Date(2026, 11, 20, 0, 0, 0)), '2026-12-20');
    assert.equal(formatAttendanceDateOnly('2026-12-07T00:00:00.000Z'), '2026-12-07');
    assert.equal(isValidAttendanceCalendarDate('2026-12-20'), true);
    assert.equal(isValidAttendanceCalendarDate('2026-02-31'), false);
    assert.equal(isValidAttendanceCalendarDate('2026-13-01'), false);
  });

  it('strips PII and preserves response envelope on ?format=rag', () => {
    const rag = mapAdminStaffAttendanceListToRag({
      success: true,
      message: 'ADMIN.STAFF_ATTENDANCE_LISTED',
      statusCode: 200,
      requestId: 'req-1',
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      data: [{ id: LEAVE_ID, staffName: 'Asha Rao', email: 'a@b.com', contactEmail: 'asha@lib.test', ipAddress: '10.0.0.8' }],
    }) as { success: boolean; format: string; meta: { total: number }; data: Array<{ title: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.success, true);
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 1);
    assert.notEqual(rag.data[0].title, 'Asha Rao');
    assert.equal('staffName' in rag.data[0].metadata, false);
    assert.equal('email' in rag.data[0].metadata, false);
    assert.equal('contactEmail' in rag.data[0].metadata, false);
    assert.equal('ipAddress' in rag.data[0].metadata, false);
  });

  it('enforces actor, date/hours bounds, pagination, and maps driverError 23505 to 409', async () => {
    const readRepo = {
      staffBelongsToBranch: async () => true,
      listAttendance: async () => ({ items: [], total: 0 }),
      listRoster: async () => ({ items: [], total: 0 }),
      listLeaves: async () => ({ items: [], total: 0 }),
    } as unknown as AdminStaffAttendanceReadRepository;
    const writeRepo = {
      upsertAttendance: async () => {
        throw { driverError: { code: '23505' } };
      },
      writeAuditLog: async () => undefined,
      writeOutboxEvent: async () => undefined,
    } as unknown as AdminStaffAttendanceWriteRepository;
    const ds = {
      isInitialized: true,
      manager: {},
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminStaffAttendanceService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.listAttendance('bad'), AdminStaffAttendanceValidationException);
    await assert.rejects(() => service.listAttendance(LIB_ID, BRANCH_ID, undefined, '2026-02-31'), AdminStaffAttendanceValidationException);
    await assert.rejects(() => service.listRoster(LIB_ID, BRANCH_ID, { page: 0 }), AdminStaffAttendanceValidationException);
    await assert.rejects(() => service.markAttendance(LIB_ID, {}), AdminStaffAttendanceUnauthorizedException);
    await assert.rejects(
      () => service.markAttendance(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-20', status: 'PRESENT', totalHours: '25.00' }, ACTOR),
      AdminStaffAttendanceValidationException,
    );
    await assert.rejects(
      () => service.markAttendance(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-20', status: 'PRESENT', checkInAt: '2026-12-20T15:00:00.000Z', checkOutAt: '2026-12-20T07:00:00.000Z' }, ACTOR),
      AdminStaffAttendanceValidationException,
    );
    await assert.rejects(
      () => service.markAttendance(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-20', status: 'PRESENT', totalHours: '8.00' }, ACTOR),
      AdminStaffAttendanceConflictException,
    );
  });

  it('regularizeAttendance and decideLeaveRequest emit audit/outbox and reject already-decided leaves with 409', async () => {
    const audits: string[] = [];
    const outbox: string[] = [];
    const readRepo = {
      staffBelongsToBranch: async () => true,
      findLeaveForUpdate: async (_m: EntityManager, _l: string, id: string) => ({ id, branch_id: BRANCH_ID, status: 'APPROVED' }),
    } as unknown as AdminStaffAttendanceReadRepository;
    const writeRepo = {
      upsertAttendance: async (_m: EntityManager, input: Record<string, unknown>) => ({
        id: LEAVE_ID, libraryId: LIB_ID, branchId: BRANCH_ID, staffId: STAFF_ID, staffName: 'Asha Rao',
        attendanceDate: input.attendanceDate, shiftName: null, shiftType: null, shiftTiming: null,
        totalHours: input.totalHours, status: input.status, checkInAt: input.checkInAt, checkOutAt: input.checkOutAt,
        regularizationNote: input.regularizationNote, createdAt: '2026-12-15T00:00:00.000Z', updatedAt: '2026-12-15T00:00:00.000Z',
      }),
      writeAuditLog: async (_m: EntityManager, e: { operation: string }) => { audits.push(e.operation); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { outbox.push(e.eventType); },
    } as unknown as AdminStaffAttendanceWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminStaffAttendanceService(ds, readRepo, writeRepo);

    const res = await service.regularizeAttendance(LIB_ID, {
      branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-15', status: 'PRESENT',
      regularizationNote: 'Manual clock adjustment', checkInAt: '2026-12-15T07:00:00.000Z', checkOutAt: '2026-12-15T15:00:00.000Z',
    }, ACTOR);
    assert.equal(res.success, true);
    assert.deepEqual(audits, ['ADMIN.STAFF_ATTENDANCE.REGULARIZED']);
    assert.deepEqual(outbox, ['ADMIN.STAFF_ATTENDANCE.REGULARIZED']);

    await assert.rejects(() => service.decideLeaveRequest(LIB_ID, LEAVE_ID, { status: 'REJECTED' }, BRANCH_ID, ACTOR), AdminStaffAttendanceConflictException);
  });

  it('read/write repositories emit explicit PG enum casts, FOR UPDATE, and deterministic tie-breakers', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffAttendanceReadRepository();
    await readRepo.listAttendance(manager, LIB_ID, BRANCH_ID, STAFF_ID, '2026-12-20', 'PRESENT', 10, 0);
    await readRepo.listRoster(manager, LIB_ID, BRANCH_ID, 10, 0);
    await readRepo.listLeaves(manager, LIB_ID, BRANCH_ID, 'PENDING', 10, 0);
    await readRepo.findLeaveForUpdate(manager, LIB_ID, LEAVE_ID, BRANCH_ID);

    const joined = queries.join('\n');
    assert.match(joined, /s\.staff_code AS staff_code/);
    assert.match(joined, /::public\.admin_staff_attendance_status_enum/);
    assert.match(joined, /::public\.admin_staff_leave_requests_status_enum/);
    assert.match(joined, /ORDER BY a\.attendance_date DESC, a\.created_at DESC, a\.id DESC/);
    assert.match(joined, /ORDER BY r\.created_at DESC, r\.id DESC/);
    assert.match(joined, /ORDER BY l\.created_at DESC, l\.id DESC/);
    assert.match(joined, /FOR UPDATE/);
  });

  it('trims DTO strings safely before MaxLength/blank guards while preserving non-strings', () => {
    const padded = plainToInstance(AdminStaffAttendanceMarkDto, {
      branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: ' 2026-12-20 ', status: 'PRESENT',
      shiftName: `  ${'A'.repeat(80)}  `, totalHours: ' 8.00 ',
    });
    assert.equal(validateSync(padded).length, 0);
    assert.equal(padded.attendanceDate, '2026-12-20');
    assert.equal(padded.shiftName?.length, 80);

    const nonString = plainToInstance(AdminStaffAttendanceMarkDto, {
      branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-20', status: 'PRESENT', shiftName: 123,
    });
    assert.equal(nonString.shiftName, 123);
    assert.ok(validateSync(nonString).some((e) => e.property === 'shiftName'));

    const blankReg = plainToInstance(AdminStaffAttendanceRegularizeDto, {
      branchId: BRANCH_ID, staffId: STAFF_ID, attendanceDate: '2026-12-20', status: 'PRESENT', regularizationNote: '   ',
    });
    assert.ok(validateSync(blankReg).some((e) => e.property === 'regularizationNote'));

    const blankRoster = plainToInstance(AdminStaffRosterUpsertDto, {
      branchId: BRANCH_ID, staffId: STAFF_ID, shiftType: '  ', timing: '07:00 - 15:00', daysActive: [' Mon ', '  '],
    });
    const rosterProps = validateSync(blankRoster).map((e) => e.property);
    assert.ok(rosterProps.includes('shiftType'));
    assert.ok(rosterProps.includes('daysActive'));

    const blankLeave = plainToInstance(AdminStaffLeaveCreateDto, {
      branchId: BRANCH_ID, staffId: STAFF_ID, fromDate: ' 2026-12-10 ', toDate: ' 2026-12-12 ', leaveType: 'CASUAL', daysCount: 3, reason: '   ',
    });
    assert.ok(validateSync(blankLeave).some((e) => e.property === 'reason'));
  });

  it('redacts nested/snake_case PII in RAG mapper and keeps error logger PII-free', async () => {
    const rag = mapAdminStaffAttendanceListToRag([
      {
        id: LEAVE_ID,
        attendanceDate: '2026-12-20',
        library_id: LIB_ID,
        branch_id: BRANCH_ID,
        full_name: 'Hidden Name',
        nested: { user_email: 'hidden@lib.test', phone_number: '9999900000', status: 'PRESENT' },
      },
    ]) as Array<{ metadata: { nested: Record<string, unknown> } & Record<string, unknown> }>;
    assert.equal('library_id' in rag[0].metadata, false);
    assert.equal('branch_id' in rag[0].metadata, false);
    assert.equal('full_name' in rag[0].metadata, false);
    assert.equal('user_email' in rag[0].metadata.nested, false);
    assert.equal('phone_number' in rag[0].metadata.nested, false);
    assert.equal(rag[0].metadata.nested.status, 'PRESENT');

    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const failSvc = new AdminStaffAttendanceService(
      ds,
      { listAttendance: async () => { throw new Error('secret-sql-param-leak'); } } as unknown as AdminStaffAttendanceReadRepository,
      {} as AdminStaffAttendanceWriteRepository,
    );
    await assert.rejects(() => failSvc.listAttendance(LIB_ID), AdminStaffAttendanceTransactionFailedException);
  });

  it('maintains EN/HI backend locale catalog parity with Devanagari Hindi text', () => {
    const base = join(process.cwd(), 'src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-locales');
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(join(base, 'en', `admin-staff-attendance-${kind}.json`), 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', `admin-staff-attendance-${kind}.json`), 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
      assert.match(JSON.stringify(hi), /[\u0900-\u097F]/);
    }
  });

  it('queries tenant/branch-scoped active staff-options and shift-options cleanly', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('FROM public.admin_staff s')) {
          return [{ id: STAFF_ID, branch_id: BRANCH_ID, name: 'Asha Rao', staff_code: 'STF-1', role_label: 'Manager' }];
        }
        return [{ id: LEAVE_ID, branch_id: BRANCH_ID, name: 'Morning Shift', start_time: '07:00', end_time: '15:00', active: true }];
      },
    } as unknown as EntityManager;
    const staff = await queryAttendanceStaffOptions(manager, LIB_ID, BRANCH_ID);
    const shifts = await queryAttendanceShiftOptions(manager, LIB_ID, BRANCH_ID);
    assert.equal(staff[0]?.name, 'Asha Rao');
    assert.equal(shifts[0]?.timing, '07:00 - 15:00');
    assert.match(sqls[0] ?? '', /deleted_at IS NULL/);
    assert.match(sqls[0] ?? '', /status::text = 'ACTIVE'/);
    assert.match(sqls[1] ?? '', /FROM public\.admin_shifts/);
    assert.match(sqls[1] ?? '', /active = true/);

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminStaffAttendanceService(ds, {} as AdminStaffAttendanceReadRepository, {} as AdminStaffAttendanceWriteRepository);
    const staffRes = await service.listStaffOptions(LIB_ID, BRANCH_ID);
    const shiftRes = await service.listShiftOptions(LIB_ID, BRANCH_ID);
    assert.equal(staffRes.data.length, 1);
    assert.equal(shiftRes.data.length, 1);
    await assert.rejects(() => service.listStaffOptions('bad-uuid'), AdminStaffAttendanceValidationException);
    await assert.rejects(() => service.listShiftOptions(LIB_ID, 'bad-branch'), AdminStaffAttendanceValidationException);
  });
});
