// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-staff-attendance (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFATTENDANCE_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/fixtures/admin-staff-attendance-8states.fixture.js';
import { createAdminStaffAttendanceHarness } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/harness/admin-staff-attendance.harness.js';
import { mapAdminStaffAttendanceListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance-rag.mapper.js';
import { AdminStaffAttendanceRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance.repository.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';
import {
  AdminStaffAttendanceConflictException,
  AdminStaffAttendanceValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const LEAVE_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminStaffAttendance unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSTAFFATTENDANCE_8_STATES).length, 8);
    assert.equal(ADMINSTAFFATTENDANCE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminStaffAttendanceHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminStaffAttendanceListToRag(ADMINSTAFFATTENDANCE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-staff-attendance');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listAttendance, listRoster, and listLeaves validate pagination and return canonical meta', async () => {
    const repo = {
      listAttendance: async () => ({ items: [], total: 0 }),
      listRoster: async () => ({ items: [], total: 0 }),
      listLeaves: async () => ({ items: [], total: 0 }),
    } as unknown as AdminStaffAttendanceRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminStaffAttendanceService(ds, repo);

    await assert.rejects(() => service.listAttendance('bad'), AdminStaffAttendanceValidationException);
    await assert.rejects(() => service.listRoster(LIB_ID, BRANCH_ID, { page: 0 }), AdminStaffAttendanceValidationException);

    const att = await service.listAttendance(LIB_ID, BRANCH_ID, undefined, undefined, undefined, { page: 1, limit: 25 });
    assert.equal(att.meta?.limit, 25);
    const ros = await service.listRoster(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(ros.meta?.total, 0);
    const lvs = await service.listLeaves(LIB_ID, BRANCH_ID, undefined, { page: 1, limit: 25 });
    assert.equal(lvs.meta?.total, 0);
  });

  it('decideLeaveRequest rejects already-decided leave requests with 409 Conflict', async () => {
    const repo = new AdminStaffAttendanceRepository();
    const manager = {
      query: async () => [{ status: 'APPROVED' }],
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager),
    } as unknown as DataSource;
    const service = new AdminStaffAttendanceService(ds, repo);

    await assert.rejects(
      () => service.decideLeaveRequest(LIB_ID, LEAVE_ID, { status: 'REJECTED' }, BRANCH_ID),
      AdminStaffAttendanceConflictException,
    );
  });
});
