// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-lockers-management (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERLOCKERSMANAGEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/fixtures/manager-lockers-management-8states.fixture.js';
import { createManagerLockersManagementHarness } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/harness/manager-lockers-management.harness.js';
import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';

describe('ManagerLockersManagement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERLOCKERSMANAGEMENT_8_STATES).length, 8);
    assert.equal(MANAGERLOCKERSMANAGEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerLockersManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerLockersManagementListToRag(MANAGERLOCKERSMANAGEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-lockers-management');
    assert.equal('email' in rag[0].metadata, false);
  });

});
