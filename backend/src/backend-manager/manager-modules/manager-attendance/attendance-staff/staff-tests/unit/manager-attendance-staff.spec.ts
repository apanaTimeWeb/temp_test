// RESPONSIBILITY: Unit tests for ManagerAttendanceStaff controllers, service, repository, and helper guards (U29).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';

import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerAttendanceStaffCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-command.controller.js';
import { ManagerAttendanceStaffQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-query.controller.js';
import { ManagerAttendanceStaffRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.js';
import {
  computeInclusiveLeaveDays,
  findOpenCheckInForCheckoutTx,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff-write.helper.js';
import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';
import type { DataSource, EntityManager } from 'typeorm';

const LIB = '11111111-1111-4111-8111-111111111111';
const BR = '22222222-2222-4222-8222-222222222222';
const BR_OTHER = '44444444-4444-4444-8444-444444444444';
const STAFF = '33333333-3333-4333-8333-333333333333';

function makeDs(queryFn?: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn ?? (async () => []) };
  return { isInitialized: true, manager, transaction: async (cb: (m: unknown) => Promise<unknown>) => cb(manager) } as unknown as DataSource;
}

describe('ManagerAttendanceStaff (U29)', () => {
  it('registers manager:attendance-staff feature entitlement metadata on both controllers', () => {
    assert.equal(Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, ManagerAttendanceStaffCommandController), 'manager:attendance-staff');
    assert.equal(Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, ManagerAttendanceStaffQueryController), 'manager:attendance-staff');
  });

  it('fails closed when manager JWT branchId is missing and blocks cross-branch overrides', async () => {
    const repo = { listActiveRoster: async () => ({ items: [], total: 0, page: 1, limit: 100 }) } as unknown as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(makeDs(), repo);
    await assert.rejects(() => svc.listRoster(LIB, {}, { actorId: STAFF, actorRole: 'MANAGER' }), ForbiddenException);
    await assert.rejects(() => svc.listRoster(LIB, { branchId: BR_OTHER }, { actorId: STAFF, branchId: BR, actorRole: 'MANAGER' }), ForbiddenException);
    const adminRes = await svc.listRoster(LIB, { branchId: BR }, { actorId: STAFF, actorRole: 'ADMIN', roles: ['ADMIN'] });
    assert.equal(adminRes.success, true);
    assert.equal(adminRes.meta?.limit, 100);
  });

  it('safely resolves default library branch when manager JWT branchId is null and rejects cross-tenant branchId', async () => {
    const repo = {
      resolveDefaultBranchId: async (_em: EntityManager, lib: string) => (lib === LIB ? BR : null),
      branchBelongsToLibrary: async (_em: EntityManager, lib: string, br: string) => lib === LIB && br === BR,
      listActiveRoster: async (_em: EntityManager, _lib: string, br: string) => {
        assert.equal(br, BR);
        return { items: [], total: 0, page: 1, limit: 100 };
      },
    } as unknown as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(makeDs(), repo);

    const fallbackRes = await svc.listRoster(LIB, {}, { actorId: STAFF, branchId: undefined, actorRole: 'MANAGER' });
    assert.equal(fallbackRes.success, true);

    await assert.rejects(
      () => svc.listRoster(LIB, { branchId: BR_OTHER }, { actorId: STAFF, branchId: undefined, actorRole: 'MANAGER' }),
      ForbiddenException,
    );
  });

  it('rejects punch when staff member is outside manager branch or attendanceDate is after tenant business date', async () => {
    const repo = { getActiveBranchStaff: async () => null } as unknown as ManagerAttendanceStaffRepository;
    const ds = makeDs(async (sql) => {
      if (sql.includes('businessDate')) return [{ businessDate: '2026-12-25' }];
      return [];
    });
    const svc = new ManagerAttendanceStaffService(ds, repo);
    await assert.rejects(
      () => svc.punchOrMark(LIB, { staffId: STAFF, attendanceDate: '2026-12-25', action: 'CHECK_IN' }, { branchId: BR, actorId: STAFF }),
      NotFoundException,
    );
    await assert.rejects(
      () => svc.punchOrMark(LIB, { staffId: STAFF, attendanceDate: '2026-12-26', action: 'CHECK_IN' }, { branchId: BR, actorId: STAFF }),
      BadRequestException,
    );
  });

  it('rejects CHECK_OUT without open check-in and supports overnight previous-day checkout', async () => {
    const emptyEm = { query: async () => [] } as unknown as EntityManager;
    await assert.rejects(() => findOpenCheckInForCheckoutTx(emptyEm, LIB, BR, STAFF, '2026-12-25'), ConflictException);

    const capturedAuditTypes: string[] = [];
    const overnightEm = {
      query: async (sql: string, params?: unknown[]) => {
        if (sql.includes('FOR UPDATE')) {
          assert.deepEqual([params?.[3], params?.[4]], ['2026-12-25', '2026-12-24']);
          return [{ id: STAFF, staff_id: STAFF, attendance_date: '2026-12-24', status: 'PRESENT', check_in_at: '2026-12-24T17:00:00Z', check_out_at: null, shift_name: 'Night', regularization_note: null }];
        }
        if (sql.includes('UPDATE public.admin_staff_attendance')) {
          return [{ id: STAFF, staff_id: STAFF, attendance_date: '2026-12-24', status: 'PRESENT', check_in_at: '2026-12-24T17:00:00Z', check_out_at: '2026-12-25T01:00:00Z', total_hours: '8.00', shift_name: 'Night', regularization_note: null }];
        }
        if (sql.includes('INSERT INTO public.audit_logs')) capturedAuditTypes.push(String(params?.[4]));
        return [];
      },
    } as unknown as EntityManager;
    const repo = new ManagerAttendanceStaffRepository();
    const out = await repo.upsertPunch(overnightEm, {
      libraryId: LIB, branchId: BR, staffId: STAFF, staffName: 'Asha Rao', attendanceDate: '2026-12-25',
      action: 'CHECK_OUT', status: 'PRESENT', shiftName: null, note: null, actorId: STAFF, actorRole: 'MANAGER', requestId: LIB,
    });
    assert.equal(out.attendanceDate, '2026-12-24');
    assert.equal(out.staffName, 'Asha Rao');
    assert.equal(out.totalHours, '8.00');
    assert.deepEqual(capturedAuditTypes, ['admin_staff_attendance']);
  });

  it('computes leave daysCount server-side, blocks overlaps with 409, and tags leave audit resource_type', async () => {
    assert.equal(computeInclusiveLeaveDays('2026-12-26', '2026-12-28'), 3);
    assert.throws(() => computeInclusiveLeaveDays('2026-12-28', '2026-12-26'), BadRequestException);

    const overlapDs = makeDs(async (sql) => {
      if (sql.includes('FROM public.admin_staff_leave_requests') && sql.includes('LIMIT 1')) return [{ id: STAFF }];
      return [];
    });
    const repo = { getActiveBranchStaff: async () => ({ id: STAFF, name: 'Asha Rao' }) } as unknown as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(overlapDs, repo);
    await assert.rejects(
      () => svc.createLeaveRequest(LIB, { staffId: STAFF, fromDate: '2026-12-26', toDate: '2026-12-27', leaveType: 'CASUAL', daysCount: 99, reason: 'Family work' }, { branchId: BR, actorId: STAFF }),
      ConflictException,
    );

    let capturedDays = 0;
    let capturedResourceType = '';
    const okRepo = new ManagerAttendanceStaffRepository();
    const okDs = makeDs(async (sql, params) => {
      if (sql.includes('SELECT id::text AS id, name FROM public.admin_staff')) {
        return [{ id: STAFF, name: 'Asha Rao' }];
      }
      if (sql.includes('INSERT INTO public.admin_staff_leave_requests')) {
        capturedDays = Number(params?.[7]);
        return [{ id: STAFF, staff_id: STAFF, from_date: '2026-12-26', to_date: '2026-12-28', leave_type: 'CASUAL', days_count: capturedDays, reason: 'Family work', status: 'PENDING' }];
      }
      if (sql.includes('INSERT INTO public.audit_logs')) capturedResourceType = String(params?.[4]);
      return [];
    });
    const okSvc = new ManagerAttendanceStaffService(okDs, {
      getActiveBranchStaff: okRepo.getActiveBranchStaff.bind(okRepo),
      createLeaveRequest: okRepo.createLeaveRequest.bind(okRepo),
    } as unknown as ManagerAttendanceStaffRepository);
    const created = await okSvc.createLeaveRequest(
      LIB,
      { staffId: STAFF, fromDate: '2026-12-26', toDate: '2026-12-28', leaveType: 'CASUAL', daysCount: 1, reason: 'Family work' },
      { branchId: BR, actorId: STAFF },
    );
    assert.equal(capturedDays, 3);
    assert.equal(created.data.staffName, 'Asha Rao');
    assert.equal(capturedResourceType, 'admin_staff_leave_requests');
  });

  it('retains deleted staff records via LEFT JOIN in attendance & leave listings', async () => {
    const repo = new ManagerAttendanceStaffRepository();
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('FROM public.admin_staff_attendance a')) {
          return [{ id: STAFF, staff_id: STAFF, staff_name: 'Deleted staff', attendance_date: '2026-12-25', status: 'PRESENT', check_in_at: null, check_out_at: null, total_hours: '0', shift_name: null, regularization_note: null }];
        }
        return [{ id: STAFF, staff_id: STAFF, staff_name: 'Deleted staff', from_date: '2026-12-26', to_date: '2026-12-26', leave_type: 'SICK', days_count: 1, reason: 'Flu', status: 'APPROVED' }];
      },
    } as unknown as EntityManager;
    const att = await repo.listAttendanceByDate(em, LIB, BR, '2026-12-25', 1, 50);
    const leaves = await repo.listLeaves(em, LIB, BR, 1, 50);
    assert.equal(att.items[0]?.staffName, 'Deleted staff');
    assert.equal(leaves.items[0]?.staffName, 'Deleted staff');
    assert.ok(sqls.every((s) => !s.includes('INNER JOIN')));
  });

  it('supports explicit HttpStatus.OK and PII-redacted ?format=rag on all three GET endpoints', async () => {
    const httpCodes = [
      Reflect.getMetadata('__httpCode__', ManagerAttendanceStaffQueryController.prototype.listAttendance),
      Reflect.getMetadata('__httpCode__', ManagerAttendanceStaffQueryController.prototype.listRoster),
      Reflect.getMetadata('__httpCode__', ManagerAttendanceStaffQueryController.prototype.listLeaves),
    ];
    assert.deepEqual(httpCodes, [200, 200, 200]);

    const stubService = {
      listAttendance: async () => ({
        success: true,
        message: 'ok',
        data: [{ id: STAFF, staffId: STAFF, staffName: 'Secret Name', attendanceDate: '2026-12-25', status: 'PRESENT', checkInAt: null, checkOutAt: null, totalHours: '0', shiftName: null, note: 'private phone 9876543210' }],
        requestId: LIB,
        statusCode: 200,
      }),
      listRoster: async () => ({
        success: true,
        message: 'ok',
        data: [{ id: STAFF, staffCode: 'STF-SECRET', name: 'Secret Name', roleLabel: 'Desk', status: 'ACTIVE' }],
        requestId: LIB,
        statusCode: 200,
      }),
      listLeaves: async () => ({
        success: true,
        message: 'ok',
        data: [{ id: STAFF, staffId: STAFF, staffName: 'Secret Name', fromDate: '2026-12-26', toDate: '2026-12-27', leaveType: 'CASUAL', daysCount: 2, reason: 'private reason', status: 'PENDING' }],
        requestId: LIB,
        statusCode: 200,
      }),
    } as unknown as ManagerAttendanceStaffService;
    const headers: Record<string, string> = {};
    const res = { setHeader: (k: string, v: string) => { headers[k] = v; } } as unknown as import('express').Response;
    const ctrl = new ManagerAttendanceStaffQueryController(stubService);
    const req = { tenantContext: { libraryId: LIB, actorId: STAFF, branchId: BR, roles: ['MANAGER'] } };

    const attRag = await ctrl.listAttendance(LIB, req, { format: 'rag' }, res);
    const rosterRag = await ctrl.listRoster(LIB, req, { format: 'rag' }, res);
    const leavesRag = await ctrl.listLeaves(LIB, req, { format: 'rag' }, res);
    assert.equal(headers['Content-Type'], 'text/markdown; charset=utf-8');
    for (const md of [attRag, rosterRag, leavesRag]) {
      assert.equal(typeof md, 'string');
      assert.equal(String(md).includes('Secret Name'), false);
      assert.equal(String(md).includes('9876543210'), false);
      assert.equal(String(md).includes('STF-SECRET'), false);
      assert.equal(String(md).includes('private reason'), false);
      assert.equal(String(md).includes(STAFF), false);
    }
  });
});
