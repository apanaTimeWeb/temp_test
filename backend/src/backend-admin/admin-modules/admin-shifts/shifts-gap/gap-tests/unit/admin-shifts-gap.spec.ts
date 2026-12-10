// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-shifts-gap (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSGAP_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/fixtures/admin-shifts-gap-8states.fixture.js';
import { createAdminShiftsGapHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/harness/admin-shifts-gap.harness.js';
import { mapAdminShiftsGapListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap-rag.mapper.js';

describe('AdminShiftsGap unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSHIFTSGAP_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSGAP_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminShiftsGapHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminShiftsGapListToRag(ADMINSHIFTSGAP_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-shifts-gap');
    assert.equal('email' in rag[0].metadata, false);
  });

});
