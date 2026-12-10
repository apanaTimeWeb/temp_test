// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-daily-settlement (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/admin-accounting-daily-settlement-8states.fixture.js';
import { createAdminAccountingDailySettlementHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/harness/admin-accounting-daily-settlement.harness.js';
import { mapAdminAccountingDailySettlementListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.js';

describe('AdminAccountingDailySettlement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingDailySettlementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingDailySettlementListToRag(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-daily-settlement');
    assert.equal('email' in rag[0].metadata, false);
  });

});
