// RESPONSIBILITY: Unit test verifying ManagerAttendanceStaffService tenant/branch guards and punch/leave persistence (S23 #1b).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';
import type { ManagerAttendanceStaffRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.js';
import type { DataSource } from 'typeorm';

const LIB = '11111111-1111-4111-8111-111111111111';
const BR = '22222222-2222-4222-8222-222222222222';
const STAFF = '33333333-3333-4333-8333-333333333333';

function makeDs(): DataSource {
  const manager = { query: async () => [] };
  return { isInitialized: true, manager, transaction: async (cb: (m: unknown) => Promise<unknown>) => cb(manager) } as unknown as DataSource;
}

describe('ManagerAttendanceStaffService', () => {
  it('fails closed when manager JWT branchId is missing', async () => {
    const repo = {} as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(makeDs(), repo);
    await assert.rejects(() => svc.listRoster(LIB, { actorId: STAFF }), ForbiddenException);
  });

  it('rejects punch when staff member is outside manager branch', async () => {
    const repo = { staffBelongsToBranch: async () => false } as unknown as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(makeDs(), repo);
    await assert.rejects(
      () => svc.punchOrMark(LIB, { staffId: STAFF, attendanceDate: '2026-12-25', action: 'CHECK_IN' }, { branchId: BR, actorId: STAFF }),
      NotFoundException,
    );
  });

  it('checks in active branch staff and returns ApiSuccess', async () => {
    let capturedAction = '';
    const repo = {
      staffBelongsToBranch: async () => true,
      upsertPunch: async (_m: unknown, p: { action: string }) => {
        capturedAction = p.action;
        return { id: STAFF, staffId: STAFF, staffName: '', attendanceDate: '2026-12-25', status: 'PRESENT', checkInAt: '2026-12-25T09:00:00Z', checkOutAt: null, totalHours: '0', shiftName: null, note: null };
      },
    } as unknown as ManagerAttendanceStaffRepository;
    const svc = new ManagerAttendanceStaffService(makeDs(), repo);
    const res = await svc.punchOrMark(LIB, { staffId: STAFF, attendanceDate: '2026-12-25', action: 'CHECK_IN' }, { branchId: BR, actorId: STAFF });
    assert.equal(res.success, true);
    assert.equal(capturedAction, 'CHECK_IN');
  });
});
