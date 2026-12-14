// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-attendance-absentee-report (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEABSENTEEREPORT_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/fixtures/manager-attendance-absentee-report-8states.fixture.js';
import { createManagerAttendanceAbsenteeReportHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/harness/manager-attendance-absentee-report.harness.js';
import { mapManagerAttendanceAbsenteeReportListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report-rag.mapper.js';
import {
  ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
  ManagerAttendanceAbsenteeReportValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerAttendanceAbsenteeReport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERATTENDANCEABSENTEEREPORT_8_STATES).length, 8);
    assert.equal(MANAGERATTENDANCEABSENTEEREPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAttendanceAbsenteeReportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAttendanceAbsenteeReportListToRag(MANAGERATTENDANCEABSENTEEREPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-attendance-absentee-report');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAttendanceAbsenteeReportValidationException('Invalid libraryId');
    const dbErr = new ManagerAttendanceAbsenteeReportDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'absentee-report-services/manager-attendance-absentee-report.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'absentee-report-repositories/manager-attendance-absentee-report.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'absentee-report-controllers/manager-attendance-absentee-report-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'absentee-report-controllers/manager-attendance-absentee-report-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /sh\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
