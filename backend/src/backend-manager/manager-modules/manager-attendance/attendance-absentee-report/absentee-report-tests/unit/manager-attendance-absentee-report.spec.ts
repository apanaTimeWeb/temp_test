// RESPONSIBILITY: Behavioral unit tests covering 8 states, DTO sanitization, branch isolation, LATERAL SQL, enum casts, audit/outbox, CSV safety, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_ABSENTEE_REPORT_EVENTS, ManagerAttendanceRecordStatus } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import { ManagerAttendanceAbsenteeReportCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-controllers/manager-attendance-absentee-report-command.controller.js';
import { ManagerAttendanceAbsenteeReportQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-controllers/manager-attendance-absentee-report-query.controller.js';
import { NotifyAbsenteeParentDto, SetAbsenteeExcusedLeaveDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import {
  ManagerAttendanceAbsenteeReportConflictException,
  ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
  ManagerAttendanceAbsenteeReportForbiddenException,
  ManagerAttendanceAbsenteeReportNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report.mapper.js';
import { mapManagerAttendanceAbsenteeReportListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report-rag.mapper.js';
import { ManagerAttendanceAbsenteeReportReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.js';
import { ManagerAttendanceAbsenteeReportRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';
import { MANAGERATTENDANCEABSENTEEREPORT_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/fixtures/manager-attendance-absentee-report-8states.fixture.js';
import { createManagerAttendanceAbsenteeReportHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/harness/manager-attendance-absentee-report.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';

function makeService(em: EntityManager): ManagerAttendanceAbsenteeReportService {
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>): Promise<T> => fn(em),
  } as unknown as DataSource;
  const readRepo = new ManagerAttendanceAbsenteeReportReadRepository();
  return new ManagerAttendanceAbsenteeReportService(ds, readRepo, new ManagerAttendanceAbsenteeReportRepository(readRepo));
}

function mockDbRow(overrides: Record<string, unknown> = {}) {
  return {
    member_id: MEMBER_ID,
    branch_id: BRANCH_ID,
    name: 'Aarav Sharma',
    member_code: 'LIB-101',
    shift_name: 'Morning',
    consecutive_absent_days: 4,
    last_seen: '2026-12-17',
    parent_phone: '9876543210',
    parent_email: 'parent@example.com',
    parent_notified: false,
    excused: false,
    leave_reason: null,
    leave_duration: null,
    ...overrides,
  };
}

describe('ManagerAttendanceAbsenteeReport behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and strips parentPhone/parentEmail/libraryId in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEABSENTEEREPORT_8_STATES).length, 8);
    assert.equal(createManagerAttendanceAbsenteeReportHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerAttendanceAbsenteeReportListToRag([
      { memberId: MEMBER_ID, branchId: BRANCH_ID, name: 'Aarav', smartId: 'LIB-101', parentPhone: '9876543210', parentEmail: 'p@x.com', libraryId: LIB_ID, daysAbsent: 4 },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-absentee-report');
    for (const k of ['parentPhone', 'parentEmail', 'libraryId', 'branchId', 'memberId', 'name', 'smartId']) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('sanitizes HTML in DTOs and neutralizes CSV formula injection (including leading whitespace)', async () => {
    assert.equal(escapeCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeCsvCell('  =CMD()'), `"'  =CMD()"`);
    const notify = plainToInstance(NotifyAbsenteeParentDto, { message: '<script>x</script>Call parent' });
    assert.equal(notify.message, 'xCall parent');
    assert.equal((await validate(notify)).length, 0);

    const leave = plainToInstance(SetAbsenteeExcusedLeaveDto, { excused: true, leaveReason: '<b>Medical</b>', leaveDuration: '5 Days' });
    assert.equal(leave.leaveReason, 'Medical');
    assert.equal((await validate(leave)).length, 0);
  });

  it('uses branch-scoped LATERAL query, returns totalPages=0 when empty, rejects branch spoof, and fails closed', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceAbsenteeReportQueryController(makeService(em));
    const empty = (await qCtrl.listAbsentees(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { minDays: 3, page: 1, limit: 20 },
    )) as { meta: { totalPages: number }; data: unknown[] };
    assert.equal(empty.meta.totalPages, 0);
    assert.match(sqls[1], /LEFT JOIN LATERAL/);
    assert.match(sqls[1], /sh\.branch_id = m\.branch_id/);
    assert.equal(sqls[1].includes(' m.email AS parent_email'), false);
    assert.match(sqls[1], /COALESCE\(NULLIF\(BTRIM\(m\.parent_email\), ''\), m\.email\) AS parent_email/);

    await assert.rejects(
      () => makeService(em).listAbsentees(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceAbsenteeReportForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAttendanceAbsenteeReportService(undefined, new ManagerAttendanceAbsenteeReportReadRepository(), new ManagerAttendanceAbsenteeReportRepository(new ManagerAttendanceAbsenteeReportReadRepository())).listAbsentees(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
    );
  });

  it('notifies parent guarding PRESENT/LATE overwrite, emits WHATSAPP outbox contract, and blocks non-ACTIVE member', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'ACTIVE' }];
        if (sql.includes('INSERT INTO public.manager_member_attendances')) return [[{ id: '77777777-7777-4777-8777-777777777777' }]];
        if (sql.includes('RETURNING id::text AS id')) return [];
        if (sql.includes('LIMIT 1') && sql.includes('FROM public.admin_members')) return [mockDbRow({ parent_notified: true })];
        return [];
      },
    } as unknown as EntityManager;
    const cmd = new ManagerAttendanceAbsenteeReportCommandController(makeService(em));
    const res = await cmd.notifyParent(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      MEMBER_ID,
      { message: 'Please check in' },
    );
    assert.equal(res.statusCode, HttpStatus.OK);
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_attendances'));
    assert.match(ins?.sql ?? '', /ON CONFLICT \(library_id, member_id, attendance_date, COALESCE\(shift_id, '00000000-0000-0000-0000-000000000000'::uuid\)\) WHERE deleted_at IS NULL/);
    assert.match(ins?.sql ?? '', /WHERE public\.manager_member_attendances\.status::text IN \('ABSENT', 'EXCUSED'\)/);
    assert.equal(ins?.params[4], '2026-12-21');
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], MANAGER_ABSENTEE_REPORT_EVENTS.PARENT_NOTIFIED);
    const payload = JSON.parse(String(outbox?.params[4] ?? '{}')) as { channel?: string; recipientPhone?: string; message?: string; logId?: string };
    assert.equal(payload.channel, 'WHATSAPP');
    assert.equal(payload.recipientPhone, '9876543210');
    assert.equal(Boolean(payload.message && payload.logId), true);
    const waLog = calls.find((c) => c.sql.includes('INSERT INTO public.admin_whatsapp_logs'));
    assert.ok(waLog, 'Expected direct admin_whatsapp_logs insert on notifyParent');
    assert.match(waLog.sql, /'QUEUED'::public\.admin_whatsapp_logs_status_enum/);
    assert.match(waLog.sql, /'MANUAL_FREE_WEB'/);
    assert.equal(waLog.sql.includes('dispatch_mode_enum'), false);
    assert.equal(waLog.params[4], '9876543210');

    // Existing PRESENT/LATE row today returns 0 rows on guarded upsert -> throws 409 Conflict!
    const emPresent = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'ACTIVE' }];
        if (sql.includes('RETURNING id::text AS id')) return [];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emPresent).setExcusedLeave(LIB_ID, MEMBER_ID, { excused: true }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceAbsenteeReportConflictException,
    );

    // Non-ACTIVE member blocked 409
    const emSuspended = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'SUSPENDED' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emSuspended).notifyParent(LIB_ID, MEMBER_ID, {}, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceAbsenteeReportConflictException,
    );
  });

  it('sets excused leave with enum cast, runs multi-page sendAlerts (>100 absentees), and throws 404 when missing', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)')) return [{ total: 102 }];
        if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'ACTIVE' }];
        if (sql.includes('RETURNING id::text AS id')) return [[{ id: '66666666-6666-4666-8666-666666666666' }]];
        if (sql.includes('WHERE m.library_id = $1::uuid AND m.id = $2::uuid')) {
          return [mockDbRow({ excused: true, leave_reason: 'Fever', leave_duration: '3 Days' })];
        }
        if (sql.includes('FROM public.admin_members m')) {
          const offset = Number(params[params.length - 1] ?? 0);
          const count = offset === 0 ? 100 : 2;
          return Array.from({ length: count }, (_, i) => mockDbRow({ member_id: `m-${offset + i}` }));
        }
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const upd = await svc.setExcusedLeave(LIB_ID, MEMBER_ID, { excused: true, leaveReason: 'Fever', leaveDuration: '3 Days' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(upd.data.excused, true);
    const updSql = calls.find((c) => c.sql.includes('SET excused ='));
    assert.match(updSql?.sql ?? '', /::public\.manager_member_attendances_status_enum/);
    assert.equal(updSql?.params[5], ManagerAttendanceRecordStatus.EXCUSED);

    const batch = await svc.sendAlerts(LIB_ID, { minDays: 2 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(batch.data.notifiedCount, 102);
    const batchWaLogs = calls.filter((c) => c.sql.includes('INSERT INTO public.admin_whatsapp_logs'));
    assert.equal(batchWaLogs.length, 102);
    assert.equal(batchWaLogs.every((c) => !c.sql.includes('dispatch_mode_enum')), true);

    await assert.rejects(
      () => makeService({ query: async () => [] } as unknown as EntityManager).setExcusedLeave(LIB_ID, MEMBER_ID, { excused: false }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceAbsenteeReportNotFoundException,
    );
  });

  it('exports multi-page formula-safe CSV with tenant businessDate filename and supports ?format=rag envelope on export', async () => {
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) return Array.from({ length: 100 }, (_, i) => mockDbRow({ member_id: `m-${i}`, name: i === 0 ? '=EVIL()' : 'Aarav' }));
        return [mockDbRow({ member_id: 'm-100', name: 'Final' })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceAbsenteeReportQueryController(makeService(em));
    const csv = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, {})) as { data: { filename: string; count: number; csv: string } };
    assert.equal(csv.data.filename, 'manager-absentee-report-2026-12-21.csv');
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);

    const rag = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { format: 'rag' })) as { format: string };
    assert.equal(rag.format, 'rag');
  });

  it('includes parent_email fallback, stops hiding on_leave members with 0 consecutive days, and excludes NULL last_seen under bounded horizons', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-27' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);
    await svc.listAbsentees(LIB_ID, { leaveStatus: 'on_leave', timeHorizon: 'this_week', minDays: 3 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const joined = sqls.join('\n');
    assert.match(joined, /COALESCE\(NULLIF\(BTRIM\(m\.parent_email\), ''\), m\.email\) AS parent_email/);
    assert.equal(joined.includes('consecutive_absent_days, 0) >= $2::int'), false);
    assert.match(joined, /q\.last_seen IS NOT NULL AND/);
  });

  it('includes latest EXCUSED rows even with 0 days when leaveStatus is omitted/all so ON LEAVE KPI stays accurate (24.2)', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);
    await svc.listAbsentees(LIB_ID, { minDays: 3 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.match(sqls[0], /latest_att\.excused = true/);

    sqls.length = 0;
    await svc.listAbsentees(LIB_ID, { leaveStatus: 'unexcused_risk', minDays: 3 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(sqls[0].includes('latest_att.excused = true'), false);
  });
});
