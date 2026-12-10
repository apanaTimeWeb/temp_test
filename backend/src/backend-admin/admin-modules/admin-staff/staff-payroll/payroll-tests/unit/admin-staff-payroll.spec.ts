// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-staff-payroll (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFPAYROLL_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/fixtures/admin-staff-payroll-8states.fixture.js';
import { createAdminStaffPayrollHarness } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/harness/admin-staff-payroll.harness.js';
import { mapAdminStaffPayrollListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';

describe('AdminStaffPayroll unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSTAFFPAYROLL_8_STATES).length, 8);
    assert.equal(ADMINSTAFFPAYROLL_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminStaffPayrollHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminStaffPayrollListToRag(ADMINSTAFFPAYROLL_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-staff-payroll');
    assert.equal('email' in rag[0].metadata, false);
  });

});
