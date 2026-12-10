// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-staff-attendance (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFATTENDANCE_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/fixtures/admin-staff-attendance-8states.fixture.js';
import { createAdminStaffAttendanceHarness } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-tests/harness/admin-staff-attendance.harness.js';
import { mapAdminStaffAttendanceListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance-rag.mapper.js';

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

});
