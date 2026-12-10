// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-accounting-daily-settlement (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/manager-accounting-daily-settlement-8states.fixture.js';
import { createManagerAccountingDailySettlementHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/harness/manager-accounting-daily-settlement.harness.js';
import { mapManagerAccountingDailySettlementListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.js';

describe('ManagerAccountingDailySettlement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    assert.equal(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAccountingDailySettlementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAccountingDailySettlementListToRag(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-accounting-daily-settlement');
    assert.equal('email' in rag[0].metadata, false);
  });

});
