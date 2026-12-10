// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-assets-register (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINASSETSREGISTER_8_STATES } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/fixtures/admin-assets-register-8states.fixture.js';
import { createAdminAssetsRegisterHarness } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/harness/admin-assets-register.harness.js';
import { mapAdminAssetsRegisterListToRag } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register-rag.mapper.js';

describe('AdminAssetsRegister unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINASSETSREGISTER_8_STATES).length, 8);
    assert.equal(ADMINASSETSREGISTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAssetsRegisterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAssetsRegisterListToRag(ADMINASSETSREGISTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-assets-register');
    assert.equal('email' in rag[0].metadata, false);
  });

});
