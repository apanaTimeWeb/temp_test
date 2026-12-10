// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-accounting-seat-gap-report (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGSEATGAPREPORT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/fixtures/manager-accounting-seat-gap-report-8states.fixture.js';
import { createManagerAccountingSeatGapReportHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/harness/manager-accounting-seat-gap-report.harness.js';
import { mapManagerAccountingSeatGapReportListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.js';

describe('ManagerAccountingSeatGapReport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGSEATGAPREPORT_8_STATES).length, 8);
    assert.equal(MANAGERACCOUNTINGSEATGAPREPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAccountingSeatGapReportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAccountingSeatGapReportListToRag(MANAGERACCOUNTINGSEATGAPREPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-accounting-seat-gap-report');
    assert.equal('email' in rag[0].metadata, false);
  });

});
