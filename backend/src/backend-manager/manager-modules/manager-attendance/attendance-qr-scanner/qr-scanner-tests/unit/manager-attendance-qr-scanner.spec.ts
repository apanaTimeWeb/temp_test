// RESPONSIBILITY: Behavioral unit tests covering 8 states, shift-grace clock, FOR UPDATE OF m, enum casts, branch isolation, audit logs, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ManagerAttendanceQrScannerCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-command.controller.js';
import { ManagerAttendanceQrScannerQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-query.controller.js';
import { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerForbiddenException,
  ManagerAttendanceQrScannerNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { ManagerAttendanceQrScannerMapper, parseShiftMinutes } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';
import { mapManagerAttendanceQrScannerListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner-rag.mapper.js';
import { ManagerAttendanceQrScannerRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.js';
import { ManagerAttendanceQrScannerService } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-services/manager-attendance-qr-scanner.service.js';
import { MANAGERATTENDANCEQRSCANNER_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/fixtures/manager-attendance-qr-scanner-8states.fixture.js';
import { createManagerAttendanceQrScannerHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/harness/manager-attendance-qr-scanner.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const ATT_ID = '66666666-6666-4666-8666-666666666666';

function makeService(em: EntityManager): ManagerAttendanceQrScannerService {
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>): Promise<T> => fn(em),
  } as unknown as DataSource;
  return new ManagerAttendanceQrScannerService(ds, new ManagerAttendanceQrScannerRepository());
}

function mockMember(overrides: Record<string, unknown> = {}) {
  return {
    id: MEMBER_ID,
    branch_id: BRANCH_ID,
    member_code: 'LIB-101',
    name: 'Rohan Verma',
    status: 'ACTIVE',
    shift_id: null,
    seat_id: null,
    shift_name: 'Morning',
    shift_start_time: '08:00 AM',
    shift_end_time: '02:00 PM',
    seat_code: 'A-10',
    ...overrides,
  };
}

describe('ManagerAttendanceQrScanner behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and strips PII/libraryId in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEQRSCANNER_8_STATES).length, 8);
    assert.equal(createManagerAttendanceQrScannerHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerAttendanceQrScannerListToRag([
      { id: ATT_ID, studentName: 'Rohan', action: 'CHECK_IN', phone: '999', libraryId: LIB_ID },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-qr-scanner');
    assert.equal('phone' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
  });

  it('parses 12h/24h shift times, derives CHECK_OUT from out_time, and sanitizes DTO', async () => {
    assert.equal(parseShiftMinutes('08:00 AM'), 480);
    assert.equal(parseShiftMinutes('02:30 PM'), 870);
    assert.equal(parseShiftMinutes('13:45'), 825);
    assert.equal(parseShiftMinutes('13:00 AM'), null);

    const mappedOut = ManagerAttendanceQrScannerMapper.toDomain({
      id: ATT_ID, member_id: MEMBER_ID, member_code: 'LIB-101', student_name: 'Rohan',
      shift_name: 'Morning', shift_start_time: '08:00 AM', shift_end_time: '02:00 PM',
      seat_code: 'A-10', attendance_date: '2026-12-21', status: 'PRESENT', in_time: '08:00', out_time: '14:00',
    });
    assert.equal(mappedOut.action, 'CHECK_OUT');
    assert.equal(mappedOut.status, 'CHECKED_OUT');

    const dto = plainToInstance(ScanManagerQrAttendanceDto, { smartId: '<b>LIB-101</b>' });
    assert.equal(dto.smartId, 'LIB-101');
    assert.equal((await validate(dto)).length, 0);
  });

  it('lists recent scans with tenant business date, branch joins, PaginationMeta, and rejects branch spoof', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:00' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAttendanceQrScannerQueryController(makeService(em));
    const res = (await qCtrl.listRecentScans(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { page: 1, limit: 20 },
    )) as { meta: { totalPages: number } };
    assert.equal(res.meta.totalPages, 0);
    assert.match(sqls[2], /m\.branch_id = a\.branch_id/);
    assert.match(sqls[2], /sh\.branch_id = a\.branch_id/);
    assert.match(sqls[2], /s\.branch_id = a\.branch_id/);

    await assert.rejects(
      () => makeService(em).listRecentScans(LIB_ID, OTHER_BRANCH_ID, {}, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAttendanceQrScannerService(undefined, new ManagerAttendanceQrScannerRepository()).listRecentScans(LIB_ID),
      ManagerAttendanceQrScannerDatabaseUnavailableException,
    );
  });

  it('blocks early check-in with [EARLY_SHIFT] 409, allows override with audit, uses FOR UPDATE OF m & enum casts', async () => {
    const emEarly = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '06:00' }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        return [];
      },
    } as unknown as EntityManager;
    const cmdEarly = new ManagerAttendanceQrScannerCommandController(makeService(emEarly));
    await assert.rejects(
      () => cmdEarly.processScan(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { memberId: MEMBER_ID }),
      (err: unknown) => err instanceof ManagerAttendanceQrScannerConflictException && err.message.startsWith('[EARLY_SHIFT]|'),
    );

    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const emOk = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '06:00' }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        if (sql.includes('FROM public.manager_member_attendances')) return [];
        return [];
      },
    } as unknown as EntityManager;
    const cmdOk = new ManagerAttendanceQrScannerCommandController(makeService(emOk));
    const scanned = await cmdOk.verifyScan(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { smartId: 'LIB-101', overrideEarly: true },
    );
    assert.equal(scanned.statusCode, HttpStatus.OK);
    assert.equal(scanned.data.action, 'CHECK_IN');
    assert.equal(scanned.data.overrideApplied, true);
    assert.match(calls.find((c) => c.sql.includes('FROM public.admin_members m'))?.sql ?? '', /FOR UPDATE OF m/);
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_attendances'));
    assert.match(ins?.sql ?? '', /ON CONFLICT \(library_id, member_id, attendance_date\)/);
    assert.match(ins?.sql ?? '', /::public\.manager_member_attendances_status_enum/);
    assert.match(ins?.sql ?? '', /::public\.manager_member_attendances_check_in_method_enum/);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')), false);

    await assert.rejects(
      () => makeService({ query: async (sql: string) => (sql.includes('businessDate') ? [{ businessDate: '2026-12-21', businessTime: '09:00' }] : []) } as unknown as EntityManager).processScan(LIB_ID, { memberId: MEMBER_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerNotFoundException,
    );
  });
});
