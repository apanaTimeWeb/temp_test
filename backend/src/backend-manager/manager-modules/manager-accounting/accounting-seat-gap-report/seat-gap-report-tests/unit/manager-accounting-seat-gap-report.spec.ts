// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-accounting-seat-gap-report (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGSEATGAPREPORT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/fixtures/manager-accounting-seat-gap-report-8states.fixture.js';
import { createManagerAccountingSeatGapReportHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/harness/manager-accounting-seat-gap-report.harness.js';
import { mapManagerAccountingSeatGapReportListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.js';
import {
  ManagerAccountingSeatGapDatabaseUnavailableException,
  ManagerAccountingSeatGapValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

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

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAccountingSeatGapValidationException('Invalid libraryId');
    const dbErr = new ManagerAccountingSeatGapDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, SQL pagination, ?format=rag wiring, and bearer auth', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'seat-gap-report-services/manager-accounting-seat-gap-report.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts'),
      'utf8',
    );
    const ctrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'seat-gap-report-controllers/manager-accounting-seat-gap-report.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(ctrlSrc, /format\s*===\s*'rag'/);
    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
  });
});
