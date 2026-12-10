// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-shifts-management (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSMANAGEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/fixtures/admin-shifts-management-8states.fixture.js';
import { createAdminShiftsManagementHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/harness/admin-shifts-management.harness.js';
import { mapAdminShiftsManagementListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management-rag.mapper.js';

describe('AdminShiftsManagement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSHIFTSMANAGEMENT_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSMANAGEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminShiftsManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminShiftsManagementListToRag(ADMINSHIFTSMANAGEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-shifts-management');
    assert.equal('email' in rag[0].metadata, false);
  });

});
