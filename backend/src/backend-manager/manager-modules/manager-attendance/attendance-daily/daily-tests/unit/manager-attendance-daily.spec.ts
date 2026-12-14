// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-attendance-daily (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEDAILY_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/fixtures/manager-attendance-daily-8states.fixture.js';
import { createManagerAttendanceDailyHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/harness/manager-attendance-daily.harness.js';
import { mapManagerAttendanceDailyListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily-rag.mapper.js';
import {
  ManagerAttendanceDailyDatabaseUnavailableException,
  ManagerAttendanceDailyValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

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

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAttendanceDailyValidationException('Invalid libraryId');
    const dbErr = new ManagerAttendanceDailyDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant joins, FOR UPDATE, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-services/manager-attendance-daily.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-repositories/manager-attendance-daily.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-controllers/manager-attendance-daily-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-controllers/manager-attendance-daily-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-dto/manager-attendance-daily.dto.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /sh\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /s\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(dtoSrc, /@ArrayMaxSize\(200\)/);
  });
});
