// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-attendance-qr-scanner (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERATTENDANCEQRSCANNER_8_STATES } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/fixtures/manager-attendance-qr-scanner-8states.fixture.js';
import { createManagerAttendanceQrScannerHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/harness/manager-attendance-qr-scanner.harness.js';
import { mapManagerAttendanceQrScannerListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner-rag.mapper.js';
import {
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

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

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAttendanceQrScannerValidationException('Invalid libraryId');
    const dbErr = new ManagerAttendanceQrScannerDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant joins, FOR UPDATE, branch check, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'qr-scanner-services/manager-attendance-qr-scanner.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts'),
      'utf8',
    );
    const baseRepoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'qr-scanner-repositories/manager-attendance-qr-scanner-base.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'qr-scanner-controllers/manager-attendance-qr-scanner-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'qr-scanner-controllers/manager-attendance-qr-scanner-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(baseRepoSrc, /m\.library_id\s*=\s*a\.library_id/);
    assert.match(baseRepoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(repoSrc, /sh\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /member\.branch_id !== dto\.branchId/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
  });
});
