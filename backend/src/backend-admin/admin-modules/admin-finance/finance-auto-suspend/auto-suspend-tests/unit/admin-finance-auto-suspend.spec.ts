// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-auto-suspend (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEAUTOSUSPEND_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/fixtures/admin-finance-auto-suspend-8states.fixture.js';
import { createAdminFinanceAutoSuspendHarness } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/harness/admin-finance-auto-suspend.harness.js';
import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';

describe('AdminFinanceAutoSuspend unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEAUTOSUSPEND_8_STATES).length, 8);
    assert.equal(ADMINFINANCEAUTOSUSPEND_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceAutoSuspendHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceAutoSuspendListToRag(ADMINFINANCEAUTOSUSPEND_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);
  });

});
