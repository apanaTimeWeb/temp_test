// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-support (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSUPPORT_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/fixtures/admin-settings-support-8states.fixture.js';
import { createAdminSettingsSupportHarness } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/harness/admin-settings-support.harness.js';
import { mapAdminSettingsSupportListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-rag.mapper.js';

describe('AdminSettingsSupport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSSUPPORT_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSUPPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsSupportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsSupportListToRag(ADMINSETTINGSSUPPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-support');
    assert.equal('email' in rag[0].metadata, false);
  });

});
