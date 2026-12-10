// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-branches (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSBRANCHES_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/fixtures/admin-settings-branches-8states.fixture.js';
import { createAdminSettingsBranchesHarness } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/harness/admin-settings-branches.harness.js';
import { mapAdminSettingsBranchesListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches-rag.mapper.js';

describe('AdminSettingsBranches unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSBRANCHES_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSBRANCHES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsBranchesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsBranchesListToRag(ADMINSETTINGSBRANCHES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-branches');
    assert.equal('email' in rag[0].metadata, false);
  });

});
