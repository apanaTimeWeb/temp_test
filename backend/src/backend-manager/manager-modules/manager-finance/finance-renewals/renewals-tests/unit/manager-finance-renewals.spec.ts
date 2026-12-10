// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-renewals (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCERENEWALS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/fixtures/manager-finance-renewals-8states.fixture.js';
import { createManagerFinanceRenewalsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/harness/manager-finance-renewals.harness.js';
import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';

describe('ManagerFinanceRenewals unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCERENEWALS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCERENEWALS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceRenewalsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceRenewalsListToRag(MANAGERFINANCERENEWALS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-renewals');
    assert.equal('email' in rag[0].metadata, false);
  });

});
