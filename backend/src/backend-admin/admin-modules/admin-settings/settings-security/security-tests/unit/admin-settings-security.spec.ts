// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-security (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSECURITY_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/fixtures/admin-settings-security-8states.fixture.js';
import { createAdminSettingsSecurityHarness } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/harness/admin-settings-security.harness.js';
import { mapAdminSettingsSecurityListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-rag.mapper.js';

describe('AdminSettingsSecurity unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSECURITY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsSecurityHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsSecurityListToRag(ADMINSETTINGSSECURITY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-security');
    assert.equal('email' in rag[0].metadata, false);
  });

});
