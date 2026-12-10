// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-profile (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSPROFILE_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/fixtures/admin-settings-profile-8states.fixture.js';
import { createAdminSettingsProfileHarness } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/harness/admin-settings-profile.harness.js';
import { mapAdminSettingsProfileListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile-rag.mapper.js';

describe('AdminSettingsProfile unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSPROFILE_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSPROFILE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsProfileHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsProfileListToRag(ADMINSETTINGSPROFILE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-profile');
    assert.equal('email' in rag[0].metadata, false);
  });

});
