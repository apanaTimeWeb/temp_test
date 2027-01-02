// RESPONSIBILITY: Behavioral unit tests covering signed idc1 QR verification, zero fuzzy match, phone blacklist, expiry date, night-shift wrap, duplicate CHECK_IN preserving out_time, JSON early-shift payload, partial unique index, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { signIdCardQrPayload, verifySignedIdCardQrPayload } from '@/core/utils/qr-id-token.utils.js';

import { ManagerAttendanceQrScannerCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-command.controller.js';
import { ManagerAttendanceQrScannerQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-query.controller.js';
import { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerForbiddenException,
  ManagerAttendanceQrScannerNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import {
  computeEarlyShiftMinutes,
  ManagerAttendanceQrScannerMapper,
  parseShiftMinutes,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';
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
    name: 'Rohan | Verma',
    status: 'ACTIVE',
    expiry_date: '2027-01-31',
    phone: '+91 98765-43210',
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
  it('verifies HMAC-signed idc1 QR tokens, rejects tampered signatures, and strips PII/IDs in RAG', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEQRSCANNER_8_STATES).length, 8);
    assert.equal(createManagerAttendanceQrScannerHarness().buildMeta(50, 2, 25).totalPages, 2);

    const token = signIdCardQrPayload({ cardId: ATT_ID, cardNumber: 'CARD-1', smartId: 'LIB-101', issuedDate: '2026-12-21' });
    assert.equal(verifySignedIdCardQrPayload(token)?.smartId, 'LIB-101');
    assert.equal(verifySignedIdCardQrPayload(`${token.slice(0, -1)}X`), null);

    const rag = mapManagerAttendanceQrScannerListToRag([
      { id: ATT_ID, studentName: 'Rohan', smartId: 'LIB-101', memberId: MEMBER_ID, branchId: BRANCH_ID, action: 'CHECK_IN', phone: '999', libraryId: LIB_ID },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-attendance-qr-scanner');
    assert.equal(rag[0].title, 'CHECK_IN');
    for (const k of ['phone', 'libraryId', 'branchId', 'memberId', 'studentName', 'smartId']) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('parses 12h/24h shift times, handles overnight shift wrap, and validates DTO up to 255 chars', async () => {
    assert.equal(parseShiftMinutes('08:00 AM'), 480);
    assert.equal(parseShiftMinutes('02:30 PM'), 870);
    assert.equal(parseShiftMinutes('13:45'), 825);
    assert.equal(parseShiftMinutes('13:00 AM'), null);
    // Night shift 22:00 - 06:00 at 01:00 AM (60m) must NOT be treated as early!
    assert.equal(computeEarlyShiftMinutes(60, '22:00', '06:00', 30), 0);
    assert.equal(computeEarlyShiftMinutes(1295, '22:00', '06:00', 30), 0); // 21:35 within grace
    assert.equal(computeEarlyShiftMinutes(600, '22:00', '06:00', 30) > 0, true); // 10:00 AM is early

    const mappedOut = ManagerAttendanceQrScannerMapper.toDomain({
      id: ATT_ID, member_id: MEMBER_ID, member_code: 'LIB-101', student_name: 'Rohan',
      shift_name: 'Morning', shift_start_time: '08:00 AM', shift_end_time: '02:00 PM',
      seat_code: 'A-10', attendance_date: '2026-12-21', status: 'PRESENT', in_time: '08:00', out_time: '14:00',
    });
    assert.equal(mappedOut.action, 'CHECK_OUT');
    assert.equal(mappedOut.status, 'CHECKED_OUT');
    const mappedNull = ManagerAttendanceQrScannerMapper.toDomain({
      id: ATT_ID, member_id: MEMBER_ID, member_code: 'LIB-101', student_name: 'Rohan',
      shift_name: null, shift_start_time: null, shift_end_time: null,
      seat_code: null, attendance_date: '2026-12-21', status: 'PRESENT', in_time: '08:00', out_time: null,
    });
    assert.equal(mappedNull.shift, '');
    assert.equal(mappedNull.seat, '');

    const token = signIdCardQrPayload({ cardId: ATT_ID, cardNumber: 'CARD-1', smartId: 'LIB-101', issuedDate: '2026-12-21' });
    const dto = plainToInstance(ScanManagerQrAttendanceDto, { smartId: token });
    assert.equal((await validate(dto)).length, 0);
  });

  it('rejects fuzzy name/phone lookup, blocks tampered QR tokens, blocks expired & phone-blacklisted members', async () => {
    const sqls: string[] = [];
    const emLookup = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:00' }];
        if (sql.includes('FROM public.admin_members m')) return [];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emLookup).processScan(LIB_ID, { smartId: '9876543210' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerNotFoundException,
    );
    const lookupSql = sqls.find((s) => s.includes('FROM public.admin_members m')) ?? '';
    assert.equal(lookupSql.includes('m.name'), true); // SELECT only
    assert.equal(lookupSql.includes('LOWER(m.name) ='), false);
    assert.equal(lookupSql.includes('m.phone ='), false);

    // Tampered idc1 token rejected 403
    await assert.rejects(
      () => makeService(emLookup).processScan(LIB_ID, { smartId: 'idc1.eyJzIjoiTElCLTEwMSJ9.invalid_sig_00000000' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerForbiddenException,
    );

    // Expired membership blocked 409
    const emExpired = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:00' }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember({ expiry_date: '2026-12-01' })];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emExpired).processScan(LIB_ID, { memberId: MEMBER_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerConflictException,
    );

    // Phone blacklist check included in SQL
    const blSqls: string[] = [];
    const emBlacklisted = {
      query: async (sql: string) => {
        blSqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '09:00' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        if (sql.includes('admin_blacklist_entries')) return [{ id: 'ban-1' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emBlacklisted).processScan(LIB_ID, { memberId: MEMBER_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerConflictException,
    );
    assert.match(blSqls.find((s) => s.includes('admin_blacklist_entries')) ?? '', /REGEXP_REPLACE\(COALESCE\(bl\.phone/);
  });

  it('lists recent scans with branch joins, rejects branch spoof, fails closed, blocks duplicate CHECK_IN preserving out_time', async () => {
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
    const res = (await qCtrl.listRecentScans(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { page: 1, limit: 20 })) as { meta: { totalPages: number } };
    assert.equal(res.meta.totalPages, 0);
    assert.match(sqls[2], /m\.branch_id = a\.branch_id/);

    await assert.rejects(
      () => makeService(em).listRecentScans(LIB_ID, OTHER_BRANCH_ID, {}, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAttendanceQrScannerService(undefined, new ManagerAttendanceQrScannerRepository()).listRecentScans(LIB_ID),
      ManagerAttendanceQrScannerDatabaseUnavailableException,
    );

    // Early check-in returns JSON payload safe against '|' in student name
    const emEarly = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '06:00' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => new ManagerAttendanceQrScannerCommandController(makeService(emEarly)).processScan(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { memberId: MEMBER_ID }),
      (err: unknown) => {
        if (!(err instanceof ManagerAttendanceQrScannerConflictException)) return false;
        if (!err.message.startsWith('[EARLY_SHIFT_JSON]')) return false;
        const parsed = JSON.parse(err.message.slice('[EARLY_SHIFT_JSON]'.length)) as { studentName: string };
        return parsed.studentName === 'Rohan | Verma';
      },
    );

    // Already checked out -> duplicate CHECK_IN rejected 409 (out_time NEVER wiped!)
    const emDupOut = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '15:00' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        if (sql.includes('admin_blacklist_entries')) return [];
        if (sql.includes('FROM public.manager_member_attendances')) return [{ id: ATT_ID, status: 'PRESENT', in_time: '08:00', out_time: '14:00' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emDupOut).processScan(LIB_ID, { memberId: MEMBER_ID, action: 'CHECK_IN' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerConflictException,
    );

    // Valid signed idc1 token check-in uses partial unique conflict & structured audit log
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const emOk = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '08:15' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        return [];
      },
    } as unknown as EntityManager;
    const validToken = signIdCardQrPayload({ cardId: ATT_ID, cardNumber: 'CARD-1', smartId: 'LIB-101', issuedDate: '2026-12-21' });
    const scanned = await new ManagerAttendanceQrScannerCommandController(makeService(emOk)).verifyScan(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { smartId: validToken },
    );
    assert.equal(scanned.statusCode, HttpStatus.OK);
    assert.equal(scanned.data.action, 'CHECK_IN');
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_attendances'));
    assert.ok(ins, 'expected INSERT INTO public.manager_member_attendances');
    assert.equal((ins?.sql ?? '').includes('deleted_at = NULL'), false);
    // Shift-aware duplicate guard relies on UQ_mgr_mem_att_member_date_shift_active (23505 -> 409 Conflict)
    assert.match(calls.find((c) => c.sql.includes('FROM public.manager_member_attendances'))?.sql ?? '', /COALESCE\(shift_id/);
    const em23505 = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '08:15' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()];
        if (sql.includes('INSERT INTO public.manager_member_attendances')) {
          throw Object.assign(new Error('duplicate key'), { code: '23505' });
        }
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(em23505).processScan(LIB_ID, { smartId: validToken }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAttendanceQrScannerConflictException,
    );
    const auditCall = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditCall);
    assert.match(String(auditCall.params.find((p) => typeof p === 'string' && p.includes('SIGNED_QR')) ?? ''), /SIGNED_QR/);
    const newValParam = auditCall.params.find((p) => typeof p === 'string' && p.startsWith('{') && p.includes('"scanMethod"'));
    assert.ok(typeof newValParam === 'string');
    const parsedAudit = JSON.parse(newValParam) as { scanMethod: string; action: string; overrideApplied: boolean };
    assert.equal(parsedAudit.scanMethod, 'SIGNED_QR');
    assert.equal(parsedAudit.action, 'CHECK_IN');
    assert.equal(parsedAudit.overrideApplied, false);
  });

  it('evaluates LATE grace on CHECK_IN and real overstay minutes on CHECK_OUT (preserving LATE status)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const emLateAndOverstay = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '08:30' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()]; // 08:00 AM - 02:00 PM
        return [];
      },
    } as unknown as EntityManager;
    await makeService(emLateAndOverstay).processScan(LIB_ID, { memberId: MEMBER_ID, action: 'CHECK_IN' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_attendances'));
    assert.equal(ins?.params[8], 'LATE');

    const outCalls: Array<{ sql: string; params: unknown[] }> = [];
    const emOut = {
      query: async (sql: string, params: unknown[] = []) => {
        outCalls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21', businessTime: '14:45' }];
        if (sql.includes('FROM public.manager_member_id_cards')) return [{ id: ATT_ID, status: 'ACTIVE', member_id: MEMBER_ID }];
        if (sql.includes('FROM public.admin_members m')) return [mockMember()]; // ends 14:00 (840m)
        if (sql.includes('FROM public.manager_member_attendances')) return [{ id: ATT_ID, status: 'LATE', in_time: '08:30', out_time: null }];
        return [];
      },
    } as unknown as EntityManager;
    await makeService(emOut).processScan(LIB_ID, { memberId: MEMBER_ID, action: 'CHECK_OUT' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const upd = outCalls.find((c) => c.sql.includes('UPDATE public.manager_member_attendances'));
    assert.equal(upd?.sql.includes("status = 'PRESENT'"), false);
    assert.equal(upd?.params[4], true);
    assert.equal(upd?.params[5], 45);
  });
});
