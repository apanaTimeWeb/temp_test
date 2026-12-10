// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-security-deposits (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/fixtures/manager-finance-security-deposits-8states.fixture.js';
import { createManagerFinanceSecurityDepositsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/harness/manager-finance-security-deposits.harness.js';
import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';

describe('ManagerFinanceSecurityDeposits unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCESECURITYDEPOSITS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceSecurityDepositsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceSecurityDepositsListToRag(MANAGERFINANCESECURITYDEPOSITS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-security-deposits');
    assert.equal('email' in rag[0].metadata, false);
  });

});
