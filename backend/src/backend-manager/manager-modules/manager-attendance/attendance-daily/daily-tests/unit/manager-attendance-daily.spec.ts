// RESPONSIBILITY: Behavioral unit tests covering 8 states, entitlement guards, eligibility/expiry, time invariants, partial unique conflict, deterministic absent streak, policy overstay fine, turnover verification, CSV truncation, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ManagerAttendanceDbCheckInMethod, ManagerAttendanceDbStatus } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import { ManagerAttendanceDailyCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-controllers/manager-attendance-daily-command.controller.js';
import { ManagerAttendanceDailyQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-controllers/manager-attendance-daily-query.controller.js';
import { BulkMarkManagerDailyAttendanceDto, ManagerAttendanceDailyQueryDto, MarkManagerDailyAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import {
  ManagerAttendanceDailyConflictException,
  ManagerAttendanceDailyDatabaseUnavailableException,
  ManagerAttendanceDailyForbiddenException,
  ManagerAttendanceDailyNotFoundException,
  ManagerAttendanceDailyValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily.mapper.js';
import { mapManagerAttendanceDailyListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily-rag.mapper.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';
import { MANAGERATTENDANCEDAILY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/fixtures/manager-attendance-daily-8states.fixture.js';
import { createManagerAttendanceDailyHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/harness/manager-attendance-daily.harness.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const REC_ID = '66666666-6666-4666-8666-666666666666';

function makeService(em: EntityManager): ManagerAttendanceDailyService {
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>): Promise<T> => fn(em),
  } as unknown as DataSource;
  const readRepo = new ManagerAttendanceDailyReadRepository();
  return new ManagerAttendanceDailyService(ds, readRepo, new ManagerAttendanceDailyRepository(readRepo));
}

function mockDbRow(overrides: Record<string, unknown> = {}) {
  return {
    id: REC_ID,
    branch_id: BRANCH_ID,
    member_id: MEMBER_ID,
    member_code: 'LIB-101',
    student_name: 'Priya Singh',
    shift_name: 'Morning',
    shift_end: '14:00',
    seat_code: 'A-12',
    attendance_date: '2026-12-21',
    status: 'PRESENT',
    in_time: '08:05',
    out_time: null,
    check_in_method: 'MANUAL',
    is_overstay: false,
    overstay_minutes: 0,
    excused: false,
    leave_reason: null,
    phone: '9876543210',
    consecutive_absent_days: 0,
    turnover_verified_at: null,
    ...overrides,
  };
}

function activeMember(overrides: Record<string, unknown> = {}) {
  return {
    id: MEMBER_ID,
    branch_id: BRANCH_ID,
    shift_id: null,
    seat_id: null,
    status: 'ACTIVE',
    expiry_date: '2027-01-31',
    phone: '9876543210',
    shift_start: '06:00',
    shift_end: '14:00',
    ...overrides,
  };
}

describe('ManagerAttendanceDaily behavioral unit suite', () => {
  it('attaches CoreFeatureEntitlementGuard and manager:attendance-daily feature key on both controllers', () => {
    for (const Ctrl of [ManagerAttendanceDailyCommandController, ManagerAttendanceDailyQueryController]) {
      const guards = (Reflect.getMetadata('__guards__', Ctrl) ?? []) as unknown[];
      assert.equal(guards.includes(CoreFeatureEntitlementGuard), true);
      assert.equal(Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, Ctrl), 'manager:attendance-daily');
    }
  });

  it('provides 8 canonical states, harness pagination, and strips PII/IDs in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEDAILY_8_STATES).length, 8);
    assert.equal(createManagerAttendanceDailyHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerAttendanceDailyListToRag([
      { id: REC_ID, studentName: 'Priya', phone: '9876543210', libraryId: LIB_ID, branchId: BRANCH_ID, memberId: MEMBER_ID, status: 'PRESENT' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-daily');
    for (const key of ['phone', 'libraryId', 'branchId', 'memberId']) assert.equal(key in rag[0].metadata, false);
  });

  it('enforces leaveReason<=255, HH:mm time regex, enum normalization, HTML sanitize, and CSV formula safety', async () => {
    assert.equal(escapeCsvCell('=EVIL()'), `"'=EVIL()"`);
    assert.equal(escapeCsvCell('  =EVIL()'), `"'  =EVIL()"`);
    const bad = plainToInstance(MarkManagerDailyAttendanceDto, { memberId: MEMBER_ID, status: 'ON_LEAVE', leaveReason: 'R'.repeat(256) });
    assert.equal((await validate(bad)).length, 1);

    const badTime = plainToInstance(MarkManagerDailyAttendanceDto, { memberId: MEMBER_ID, status: 'PRESENT', inTime: '25:99' });
    assert.equal((await validate(badTime)).length, 1);

    const good = plainToInstance(MarkManagerDailyAttendanceDto, {
      memberId: MEMBER_ID, status: 'on-leave', checkInMethod: 'qr', leaveReason: '<b>Fever</b>', outTime: '',
    });
    assert.equal(good.status, 'ON_LEAVE');
    assert.equal(good.checkInMethod, 'QR');
    assert.equal(good.leaveReason, 'Fever');
    assert.equal((await validate(good)).length, 0);

    const q = plainToInstance(ManagerAttendanceDailyQueryDto, { status: 'checked-in', format: 'rag' });
    assert.equal(q.status, 'CHECKED_IN');
    assert.equal((await validate(q)).length, 0);

    const bulk = plainToInstance(BulkMarkManagerDailyAttendanceDto, { records: [{ memberId: MEMBER_ID, status: 'PRESENT' }] });
    assert.equal((await validate(bulk)).length, 0);
  });

  it('enforces branch-scoped joins, historical deactivated retention, totalPages=0, rejects branch spoof, and fails closed', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceDailyQueryController(makeService(em));
    const empty = (await qCtrl.listDailyAttendance(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { status: 'OVERSTAY', page: 1, limit: 20 },
    )) as { meta: { totalPages: number } };
    assert.equal(empty.meta.totalPages, 0);
    assert.match(sqls[2], /a\.branch_id = m\.branch_id/);
    assert.match(sqls[2], /sh\.branch_id = m\.branch_id/);
    assert.match(sqls[2], /s\.branch_id = m\.branch_id/);
    assert.match(sqls[2], /OR a\.id IS NOT NULL/);

    await assert.rejects(
      () => makeService(em).listDailyAttendance(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAttendanceDailyService(undefined, new ManagerAttendanceDailyReadRepository(), new ManagerAttendanceDailyRepository(new ManagerAttendanceDailyReadRepository())).listDailyAttendance(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAttendanceDailyDatabaseUnavailableException,
    );
  });

  it('blocks SUSPENDED/EXPIRED check-in, enforces CHECKED_OUT inTime & time order, and allows overnight shift checkout', async () => {
    const makeCheckEm = (memberOverride: Record<string, unknown>, existingRows: unknown[] = []) =>
      ({
        query: async (sql: string) => {
          if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
          if (sql.includes('FROM public.admin_members m')) return [activeMember(memberOverride)];
          if (sql.includes('admin_blacklist_entries')) return [];
          if (sql.includes('FROM public.manager_member_attendances') && sql.includes('FOR UPDATE')) return existingRows;
          if (sql.includes('ORDER BY attendance_date DESC')) return [];
          if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'PRESENT', out_time: '06:15', turnover_verified_at: '2026-12-21T06:15:00Z' })];
          return [];
        },
      }) as unknown as EntityManager;

    await assert.rejects(
      () => makeService(makeCheckEm({ status: 'SUSPENDED' })).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'PRESENT' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyConflictException,
    );
    await assert.rejects(
      () => makeService(makeCheckEm({ expiry_date: '2026-12-01' })).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'CHECKED_IN' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyConflictException,
    );
    await assert.rejects(
      () => makeService(makeCheckEm({})).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'CHECKED_OUT' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyValidationException,
    );
    await assert.rejects(
      () => makeService(makeCheckEm({})).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'CHECKED_OUT', inTime: '10:00', outTime: '09:00' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyValidationException,
    );
    // Overnight shift (22:00-06:00) allows outTime 06:15 < inTime 22:00
    const overnight = await makeService(makeCheckEm({ shift_start: '22:00', shift_end: '06:00' })).markAttendance(
      LIB_ID,
      { memberId: MEMBER_ID, status: 'CHECKED_OUT', inTime: '22:00', outTime: '06:15' },
      { actorId: ACTOR_ID, branchId: BRANCH_ID },
    );
    assert.equal(overnight.data.isTurnoverVerified, true);
  });

  it('uses partial unique conflict, recomputes absent streak deterministically, rejects tampered fine, and applies server policy fine', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members m')) return [activeMember()];
        if (sql.includes('admin_blacklist_entries')) return [];
        if (sql.includes('FROM public.manager_member_attendances') && sql.includes('FOR UPDATE')) return [{ id: REC_ID, status: 'ABSENT', excused: false, in_time: null }];
        if (sql.includes('ORDER BY attendance_date DESC')) {
          return [
            { attendance_date: '2026-12-21', status: 'ABSENT', excused: false },
            { attendance_date: '2026-12-20', status: 'ABSENT', excused: false },
            { attendance_date: '2026-12-18', status: 'ABSENT', excused: false }, // gap on 19th stops streak at 2!
          ];
        }
        if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'ABSENT', consecutive_absent_days: 2 })];
        return [];
      },
    } as unknown as EntityManager;
    const cmd = new ManagerAttendanceDailyCommandController(makeService(em));
    const res = await cmd.markAttendance(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { memberId: MEMBER_ID, status: 'ABSENT', checkInMethod: 'QR' },
    );
    assert.equal(res.statusCode, HttpStatus.OK);
    const updAtt = calls.find((c) => c.sql.includes('UPDATE public.manager_member_attendances'));
    assert.equal(updAtt?.params[2], ManagerAttendanceDbStatus.ABSENT);
    assert.equal(updAtt?.params[5], ManagerAttendanceDbCheckInMethod.QR_SCANNER);
    const streakUpd = calls.find((c) => c.sql.includes('SET consecutive_absent_days = $4::int'));
    assert.equal(streakUpd?.params[3], 2);

    // Partial unique index on new insert (no deleted_at = NULL revive!)
    const insertCalls: string[] = [];
    const emNew = {
      query: async (sql: string) => {
        insertCalls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members m')) return [activeMember()];
        if (sql.includes('admin_blacklist_entries')) return [];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('ORDER BY attendance_date DESC')) return [];
        if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'EXCUSED', excused: true })];
        return [];
      },
    } as unknown as EntityManager;
    const bulk = await new ManagerAttendanceDailyCommandController(makeService(emNew)).bulkMarkAttendance(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { records: [{ memberId: MEMBER_ID, status: 'ON_LEAVE' }] },
    );
    assert.equal(bulk.data.length, 1);
    const insertSql = insertCalls.find((s) => s.includes('INSERT INTO public.manager_member_attendances')) ?? '';
    assert.match(insertSql, /ON CONFLICT \(library_id, member_id, attendance_date, COALESCE\(shift_id, '00000000-0000-0000-0000-000000000000'::uuid\)\) WHERE deleted_at IS NULL/);
    assert.equal(insertSql.includes('deleted_at = NULL'), false);

    // Client-supplied overstayFineMinor rejected without matching policy
    const emFine = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members m')) return [activeMember()];
        if (sql.includes('admin_blacklist_entries')) return [];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('ORDER BY attendance_date DESC')) return [];
        if (sql.includes('to_regclass')) return [{ reg: null }];
        if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'PRESENT' })];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emFine).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'OVERSTAY', isOverstay: true, overstayFineMinor: 500000 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyValidationException,
    );

    // Server policy fine applied when configured
    const policyCalls: Array<{ sql: string; params: unknown[] }> = [];
    const emPolicy = {
      query: async (sql: string, params: unknown[] = []) => {
        policyCalls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members m')) return [activeMember()];
        if (sql.includes('admin_blacklist_entries')) return [];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('ORDER BY attendance_date DESC')) return [];
        if (sql.includes('to_regclass')) return [{ reg: 'public.admin_library_pricing_rules' }];
        if (sql.includes('admin_library_pricing_rules')) return [{ config: { overstayFineMinor: 3500 } }];
        if (sql.includes('FROM public.manager_fines')) return [];
        if (sql.includes('LIMIT 1')) return [mockDbRow({ is_overstay: true })];
        return [];
      },
    } as unknown as EntityManager;
    await makeService(emPolicy).markAttendance(
      LIB_ID,
      { memberId: MEMBER_ID, status: 'OVERSTAY', isOverstay: true, applyOverstayFine: true },
      { actorId: ACTOR_ID, branchId: BRANCH_ID },
    );
    const fineIns = policyCalls.find((c) => c.sql.includes('INSERT INTO public.manager_fines'));
    assert.equal(fineIns?.params[4], '3500');

    await assert.rejects(
      () => makeService({ query: async (sql: string) => (sql.includes('businessDate') ? [{ businessDate: '2026-12-21', businessTime: '09:30' }] : []) } as unknown as EntityManager).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'PRESENT' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyNotFoundException,
    );
  });

  it('exports multi-page formula-safe CSV with truncation metadata and supports ?format=rag', async () => {
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('COUNT(*)')) return [{ total: 1050 }];
        const offset = Number(params[params.length - 1] ?? 0);
        return Array.from({ length: 100 }, (_, i) => mockDbRow({ id: `r-${offset + i}`, student_name: offset === 0 && i === 0 ? '=EVIL()' : 'Priya' }));
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceDailyQueryController(makeService(em));
    const csv = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, {})) as {
      data: { filename: string; count: number; totalMatching: number; truncated: boolean; csv: string };
    };
    assert.equal(csv.data.filename, 'manager-attendance-2026-12-21.csv');
    assert.equal(csv.data.count, 1000);
    assert.equal(csv.data.totalMatching, 1050);
    assert.equal(csv.data.truncated, true);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);

    const rag = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { format: 'rag' })) as { format: string };
    assert.equal(rag.format, 'rag');
  });
});
