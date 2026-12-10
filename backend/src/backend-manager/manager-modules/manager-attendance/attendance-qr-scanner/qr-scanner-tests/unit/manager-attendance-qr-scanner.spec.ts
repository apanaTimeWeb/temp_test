// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-attendance-qr-scanner (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEQRSCANNER_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/fixtures/manager-attendance-qr-scanner-8states.fixture.js';
import { createManagerAttendanceQrScannerHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/harness/manager-attendance-qr-scanner.harness.js';
import { mapManagerAttendanceQrScannerListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner-rag.mapper.js';

describe('ManagerAttendanceQrScanner unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEQRSCANNER_8_STATES).length, 8);
    assert.equal(MANAGERATTENDANCEQRSCANNER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAttendanceQrScannerHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAttendanceQrScannerListToRag(MANAGERATTENDANCEQRSCANNER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-attendance-qr-scanner');
    assert.equal('email' in rag[0].metadata, false);
  });

});
