// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-assets-maintenance (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERASSETSMAINTENANCE_8_STATES } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/fixtures/manager-assets-maintenance-8states.fixture.js';
import { createManagerAssetsMaintenanceHarness } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/harness/manager-assets-maintenance.harness.js';
import { mapManagerAssetsMaintenanceListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance-rag.mapper.js';

describe('ManagerAssetsMaintenance unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERASSETSMAINTENANCE_8_STATES).length, 8);
    assert.equal(MANAGERASSETSMAINTENANCE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAssetsMaintenanceHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAssetsMaintenanceListToRag(MANAGERASSETSMAINTENANCE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-assets-maintenance');
    assert.equal('email' in rag[0].metadata, false);
  });

});
