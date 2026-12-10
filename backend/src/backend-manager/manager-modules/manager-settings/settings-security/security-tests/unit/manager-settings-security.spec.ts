// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-settings-security (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERSETTINGSSECURITY_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/fixtures/manager-settings-security-8states.fixture.js';
import { createManagerSettingsSecurityHarness } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/harness/manager-settings-security.harness.js';
import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';

describe('ManagerSettingsSecurity unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(MANAGERSETTINGSSECURITY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSettingsSecurityHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSettingsSecurityListToRag(MANAGERSETTINGSSECURITY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-settings-security');
    assert.equal('email' in rag[0].metadata, false);
  });

});
