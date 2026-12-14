// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-attendance-monthly-history (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEMONTHLYHISTORY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/fixtures/manager-attendance-monthly-history-8states.fixture.js';
import { createManagerAttendanceMonthlyHistoryHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/harness/manager-attendance-monthly-history.harness.js';
import { mapManagerAttendanceMonthlyHistoryListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history-rag.mapper.js';
import {
  ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
  ManagerAttendanceMonthlyHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-exceptions/manager-attendance-monthly-history.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerAttendanceMonthlyHistory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEMONTHLYHISTORY_8_STATES).length, 8);
    assert.equal(MANAGERATTENDANCEMONTHLYHISTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAttendanceMonthlyHistoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAttendanceMonthlyHistoryListToRag(MANAGERATTENDANCEMONTHLYHISTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-attendance-monthly-history');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAttendanceMonthlyHistoryValidationException('Invalid libraryId');
    const dbErr = new ManagerAttendanceMonthlyHistoryDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, tenant joins, SQL pagination, ?format=rag wiring, and bearer auth', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'monthly-history-services/manager-attendance-monthly-history.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'monthly-history-repositories/manager-attendance-monthly-history.repository.ts'),
      'utf8',
    );
    const ctrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'monthly-history-controllers/manager-attendance-monthly-history.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(repoSrc, /sh\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /s\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(ctrlSrc, /format\s*===\s*'rag'/);
    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
  });
});
