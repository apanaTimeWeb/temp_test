// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-collect-fee (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCECOLLECTFEE_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/fixtures/manager-finance-collect-fee-8states.fixture.js';
import { createManagerFinanceCollectFeeHarness } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/harness/manager-finance-collect-fee.harness.js';
import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';

describe('ManagerFinanceCollectFee unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCECOLLECTFEE_8_STATES).length, 8);
    assert.equal(MANAGERFINANCECOLLECTFEE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceCollectFeeHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceCollectFeeListToRag(MANAGERFINANCECOLLECTFEE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-collect-fee');
    assert.equal('email' in rag[0].metadata, false);
  });

});
