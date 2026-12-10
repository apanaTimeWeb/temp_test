// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-attendance-daily (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEDAILY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/fixtures/manager-attendance-daily-8states.fixture.js';
import { createManagerAttendanceDailyHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/harness/manager-attendance-daily.harness.js';
import { mapManagerAttendanceDailyListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily-rag.mapper.js';

describe('ManagerAttendanceDaily unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEDAILY_8_STATES).length, 8);
    assert.equal(MANAGERATTENDANCEDAILY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAttendanceDailyHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAttendanceDailyListToRag(MANAGERATTENDANCEDAILY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-attendance-daily');
    assert.equal('email' in rag[0].metadata, false);
  });

});
