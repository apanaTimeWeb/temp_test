// RESPONSIBILITY: Behavioral unit tests covering 8 states, EXCUSED status fix, UTC calendar math, branch isolation, CSV safety, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ManagerAttendanceMonthlyHistoryQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-controllers/manager-attendance-monthly-history.controller.js';
import { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';
import {
  ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
  ManagerAttendanceMonthlyHistoryForbiddenException,
  ManagerAttendanceMonthlyHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-exceptions/manager-attendance-monthly-history.exceptions.js';
import {
  buildMemberMonthlySummary,
  computeStudyHours,
  escapeCsvCell,
  mapMonthlyDayStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history.mapper.js';
import { mapManagerAttendanceMonthlyHistoryListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history-rag.mapper.js';
import { ManagerAttendanceMonthlyHistoryRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-repositories/manager-attendance-monthly-history.repository.js';
import { ManagerAttendanceMonthlyHistoryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-services/manager-attendance-monthly-history.service.js';
import { MANAGERATTENDANCEMONTHLYHISTORY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/fixtures/manager-attendance-monthly-history-8states.fixture.js';
import { createManagerAttendanceMonthlyHistoryHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/harness/manager-attendance-monthly-history.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';

function makeService(em: EntityManager): ManagerAttendanceMonthlyHistoryService {
  const ds = { isInitialized: true, manager: em } as unknown as DataSource;
  return new ManagerAttendanceMonthlyHistoryService(ds, new ManagerAttendanceMonthlyHistoryRepository());
}

describe('ManagerAttendanceMonthlyHistory behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and strips PII/libraryId in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEMONTHLYHISTORY_8_STATES).length, 8);
    assert.equal(createManagerAttendanceMonthlyHistoryHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerAttendanceMonthlyHistoryListToRag([
      { studentId: MEMBER_ID, studentName: 'Ananya', email: 'a@x.com', phone: '999', libraryId: LIB_ID, branchId: BRANCH_ID, attendanceRate: 85 },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-monthly-history');
    for (const k of ['email', 'libraryId', 'branchId', 'studentId']) assert.equal(k in rag[0].metadata, false);
  });

  it('maps EXCUSED -> leave (distinct from holiday), computes night-shift wrap hours, and sanitizes CSV/DTO', async () => {
    assert.equal(mapMonthlyDayStatus('EXCUSED'), 'leave');
    assert.equal(mapMonthlyDayStatus('ON_LEAVE'), 'leave');
    assert.equal(mapMonthlyDayStatus('HOLIDAY'), 'holiday');
    assert.equal(mapMonthlyDayStatus('LATE'), 'late');
    assert.equal(mapMonthlyDayStatus('ABSENT'), 'absent');
    assert.equal(mapMonthlyDayStatus('PRESENT'), 'present');
    assert.equal(computeStudyHours('08:30', '14:00'), 5.5);
    assert.equal(computeStudyHours('22:00', '06:00'), 8);
    assert.equal(computeStudyHours('—', '14:00'), 0);
    assert.equal(computeStudyHours('99:00', '14:00'), 0);
    assert.equal(escapeCsvCell('=EVIL()'), `"'=EVIL()"`);
    assert.equal(escapeCsvCell('  =EVIL()'), `"'  =EVIL()"`);

    const bad = plainToInstance(ManagerAttendanceMonthlyHistoryQueryDto, { month: '2026-13' });
    assert.equal((await validate(bad)).length, 1);
    const good = plainToInstance(ManagerAttendanceMonthlyHistoryQueryDto, { smartId: '<b>LIB-1</b>', month: '2026-12' });
    assert.equal(good.smartId, 'LIB-1');
    assert.equal((await validate(good)).length, 0);
  });

  it('enforces branch-scoped joins, returns totalPages=0 when empty, rejects invalid month/branch spoof, and fails closed', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('businessMonth')) return [{ businessMonth: '2026-12' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ctrl = new ManagerAttendanceMonthlyHistoryQueryController(makeService(em));
    const empty = (await ctrl.getMonthlySummaries(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { page: 1, limit: 20 },
    )) as { meta: { totalPages: number }; data: unknown[] };
    assert.equal(empty.meta.totalPages, 0);
    assert.match(sqls[2], /sh\.branch_id = m\.branch_id/);
    assert.match(sqls[2], /s\.branch_id = m\.branch_id/);

    await assert.rejects(
      () => makeService(em).getMonthlySummaries(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceMonthlyHistoryForbiddenException,
    );
    await assert.rejects(
      () => makeService(em).getMonthlySummaries(LIB_ID, { month: 'bad' }, { actorId: ACTOR_ID }),
      ManagerAttendanceMonthlyHistoryValidationException,
    );
    await assert.rejects(
      () => new ManagerAttendanceMonthlyHistoryService(undefined, new ManagerAttendanceMonthlyHistoryRepository()).getMonthlySummaries(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
    );
  });

  it('aggregates EXCUSED as leave, caps current-month denominator to businessDate, retains deleted members, and exports CSV with truncation metadata', async () => {
    const memberSqls: string[] = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-03', businessMonth: '2026-12' }];
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('FROM public.admin_members m')) {
          memberSqls.push(sql);
          return [{ id: MEMBER_ID, name: '=EVIL()', member_code: 'LIB-101', shift_name: 'Morning', seat_code: 'A-1' }];
        }
        if (sql.includes('FROM public.manager_member_attendances')) {
          assert.match(sql, /branch_id = \$5::uuid/);
          assert.equal(params[4], BRANCH_ID);
          return [
            { member_id: MEMBER_ID, attendance_date: '2026-12-01', status: 'PRESENT', in_time: '08:00', out_time: '12:00', check_in_method: 'QR_SCANNER' },
            { member_id: MEMBER_ID, attendance_date: '2026-12-02', status: 'EXCUSED', in_time: null, out_time: null, check_in_method: 'MANUAL' },
            { member_id: MEMBER_ID, attendance_date: '2026-12-03', status: 'LATE', in_time: '22:00', out_time: '06:00', check_in_method: 'MANUAL' },
          ];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ctrl = new ManagerAttendanceMonthlyHistoryQueryController(makeService(em));
    const res = (await ctrl.getMonthlySummaries(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { month: '2026-12' },
    )) as { data: Array<{ presentDays: number; lateDays: number; holidayDays: number; leaveDays: number; totalWorkingDays: number; attendanceRate: number; totalStudyHours: number }> };
    assert.equal(res.data[0].presentDays, 1);
    assert.equal(res.data[0].lateDays, 1);
    assert.equal(res.data[0].leaveDays, 1);
    // On Dec 3, 0 Sundays have elapsed in Dec 2026 (first Sunday is Dec 6); elapsed working days = 3 - 1 leave = 2 -> 2/2 = 100%.
    assert.equal(res.data[0].holidayDays, 0);
    assert.equal(res.data[0].totalWorkingDays, 2);
    assert.equal(res.data[0].attendanceRate, 100);
    // 4h (Dec 1) + 8h night shift wrap (Dec 3) = 12h
    assert.equal(res.data[0].totalStudyHours, 12);
    assert.match(memberSqls[0], /OR EXISTS/);

    const csv = (await ctrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { month: '2026-12' })) as { data: { count: number; truncated: boolean; csv: string } };
    assert.equal(csv.data.count, 1);
    assert.equal(csv.data.truncated, false);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);

    const rag = (await ctrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { month: '2026-12', format: 'rag' })) as { format: string };
    assert.equal(rag.format, 'rag');
  });

  it('clamps working-days denominator to member join_date so new admissions are not flagged dropout risk', () => {
    const logs = new Map([
      ['2026-12-26', { member_id: MEMBER_ID, attendance_date: '2026-12-26', status: 'PRESENT', in_time: '08:00', out_time: '12:00', check_in_method: 'MANUAL' }],
    ]);
    // Dec 25..27 (Dec 27 is Sunday) => only 2 eligible working days (Dec 25, Dec 26)
    const summary = buildMemberMonthlySummary(
      { id: MEMBER_ID, name: 'New Joiner', member_code: 'SM-NEW', shift_name: 'Morning Shift', seat_code: 'A-01', join_date: '2026-12-25' },
      logs, '2026-12', 2026, 12, 31, 'December 2026', '2026-12-27',
    );
    assert.equal(summary.totalWorkingDays, 2);
    assert.equal(summary.attendanceRate, 50);
  });

  it('queries public.admin_holidays and excludes declared branch/library holidays from working-days penalty (23.1)', async () => {
    const em = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-03', businessMonth: '2026-12' }];
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('FROM public.admin_members m')) {
          return [{ id: MEMBER_ID, name: 'Aarav', member_code: 'LIB-101', shift_name: 'Morning', seat_code: 'A-1' }];
        }
        if (sql.includes('FROM public.manager_member_attendances')) {
          return [
            { member_id: MEMBER_ID, attendance_date: '2026-12-01', status: 'PRESENT', in_time: '08:00', out_time: '12:00', check_in_method: 'QR_SCANNER' },
            { member_id: MEMBER_ID, attendance_date: '2026-12-03', status: 'PRESENT', in_time: '08:00', out_time: '12:00', check_in_method: 'QR_SCANNER' },
          ];
        }
        if (sql.includes('FROM public.admin_holidays')) {
          return [{ holidayDate: '2026-12-02' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ctrl = new ManagerAttendanceMonthlyHistoryQueryController(makeService(em));
    const res = (await ctrl.getMonthlySummaries(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { month: '2026-12' },
    )) as { data: Array<{ presentDays: number; holidayDays: number; totalWorkingDays: number; attendanceRate: number }> };
    assert.equal(res.data[0].presentDays, 2);
    // On Dec 3, only Dec 2 declared holiday has elapsed (no unelapsed future Sundays counted) = 1 holidayDay; working days = 2 -> 2/2 = 100%.
    assert.equal(res.data[0].holidayDays, 1);
    assert.equal(res.data[0].totalWorkingDays, 2);
    assert.equal(res.data[0].attendanceRate, 100);
  });
});
