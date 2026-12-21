// RESPONSIBILITY: Behavioral unit tests covering 8 states, DTO widths/enums, branch isolation, absent-streak idempotency, enum casts, audit logs, CSV safety, and RAG PII stripping.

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
  ManagerAttendanceDailyDatabaseUnavailableException,
  ManagerAttendanceDailyForbiddenException,
  ManagerAttendanceDailyNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily.mapper.js';
import { mapManagerAttendanceDailyListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily-rag.mapper.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';
import { MANAGERATTENDANCEDAILY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/fixtures/manager-attendance-daily-8states.fixture.js';
import { createManagerAttendanceDailyHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/harness/manager-attendance-daily.harness.js';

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
    ...overrides,
  };
}

describe('ManagerAttendanceDaily behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and strips phone/libraryId in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEDAILY_8_STATES).length, 8);
    assert.equal(createManagerAttendanceDailyHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerAttendanceDailyListToRag([
      { id: REC_ID, studentName: 'Priya', phone: '9876543210', libraryId: LIB_ID, status: 'PRESENT' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-daily');
    assert.equal('phone' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
  });

  it('enforces leaveReason<=255, enum normalization, HTML sanitize, and CSV formula safety (including leading whitespace)', async () => {
    assert.equal(escapeCsvCell('=EVIL()'), `"'=EVIL()"`);
    assert.equal(escapeCsvCell('  =EVIL()'), `"'  =EVIL()"`);
    const bad = plainToInstance(MarkManagerDailyAttendanceDto, {
      memberId: MEMBER_ID,
      status: 'ON_LEAVE',
      leaveReason: 'R'.repeat(256),
    });
    assert.equal((await validate(bad)).length, 1);

    const good = plainToInstance(MarkManagerDailyAttendanceDto, {
      memberId: MEMBER_ID,
      status: 'on-leave',
      checkInMethod: 'qr',
      leaveReason: '<b>Fever</b>',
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

  it('enforces branch-scoped joins, totalPages=0 when empty, rejects branch spoof, and fails closed', async () => {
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
    assert.match(sqls[2], /COALESCE\(a\.is_overstay, false\) = true/);

    await assert.rejects(
      () => makeService(em).listDailyAttendance(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAttendanceDailyService(undefined, new ManagerAttendanceDailyReadRepository(), new ManagerAttendanceDailyRepository(new ManagerAttendanceDailyReadRepository())).listDailyAttendance(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAttendanceDailyDatabaseUnavailableException,
    );
  });

  it('maps legacy ON_LEAVE/QR to live PG enums, uses business clock, and prevents absent-streak double-count', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, shift_id: null, seat_id: null }];
        if (sql.includes('FROM public.manager_member_attendances') && sql.includes('FOR UPDATE')) return [{ id: REC_ID, status: 'ABSENT', excused: false }];
        if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'ABSENT' })];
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
    assert.match(updAtt?.sql ?? '', /::public\.manager_member_attendances_status_enum/);
    assert.match(updAtt?.sql ?? '', /::public\.manager_member_attendances_check_in_method_enum/);
    assert.equal(updAtt?.params[2], ManagerAttendanceDbStatus.ABSENT);
    assert.equal(updAtt?.params[5], ManagerAttendanceDbCheckInMethod.QR_SCANNER);
    // Already unexcused ABSENT on same date -> MUST NOT increment consecutive_absent_days again!
    assert.equal(calls.some((c) => c.sql.includes('consecutive_absent_days = COALESCE')), false);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')), false);

    const emNew = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, shift_id: null, seat_id: null }];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('LIMIT 1')) return [mockDbRow({ status: 'EXCUSED', excused: true })];
        return [];
      },
    } as unknown as EntityManager;
    const bulk = await cmd.bulkMarkAttendance(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { records: [{ memberId: MEMBER_ID, status: 'ON_LEAVE' }] },
    );
    assert.equal(bulk.data.length, 1);

    await assert.rejects(
      () => makeService({ query: async (sql: string) => (sql.includes('businessDate') ? [{ businessDate: '2026-12-21', businessTime: '09:30' }] : []) } as unknown as EntityManager).markAttendance(LIB_ID, { memberId: MEMBER_ID, status: 'PRESENT' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceDailyNotFoundException,
    );
  });

  it('exports multi-page formula-safe CSV with targetDate filename and supports ?format=rag envelope on export', async () => {
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:30' }];
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) return Array.from({ length: 100 }, (_, i) => mockDbRow({ id: `r-${i}`, student_name: i === 0 ? '=EVIL()' : 'Priya' }));
        return [mockDbRow({ id: 'r-100', student_name: 'Final' })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceDailyQueryController(makeService(em));
    const csv = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, {})) as { data: { filename: string; count: number; csv: string } };
    assert.equal(csv.data.filename, 'manager-attendance-2026-12-21.csv');
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);

    const rag = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { format: 'rag' })) as { format: string };
    assert.equal(rag.format, 'rag');
  });
});
