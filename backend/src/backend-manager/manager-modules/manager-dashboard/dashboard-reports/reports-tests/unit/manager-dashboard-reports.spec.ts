// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-dashboard-reports (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERDASHBOARDREPORTS_8_STATES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/fixtures/manager-dashboard-reports-8states.fixture.js';
import { createManagerDashboardReportsHarness } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/harness/manager-dashboard-reports.harness.js';
import { mapManagerDashboardReportsListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports-rag.mapper.js';
import {
  ManagerDashboardReportsDatabaseUnavailableException,
  ManagerDashboardReportsValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-exceptions/manager-dashboard-reports.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerDashboardReports unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERDASHBOARDREPORTS_8_STATES).length, 8);
    assert.equal(MANAGERDASHBOARDREPORTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerDashboardReportsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerDashboardReportsListToRag(MANAGERDASHBOARDREPORTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-dashboard-reports');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerDashboardReportsValidationException('Invalid libraryId');
    const dbErr = new ManagerDashboardReportsDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, tenant joins, ?format=rag wiring, and bearer auth', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'reports-services/manager-dashboard-reports.service.ts'),
      'utf8',
    );
    const sqlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'reports-repositories/manager-dashboard-reports-sql.helper.ts'),
      'utf8',
    );
    const ctrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'reports-controllers/manager-dashboard-reports.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(sqlSrc, /a\.library_id\s*=\s*l\.library_id/);
    assert.match(ctrlSrc, /format\s*===\s*'rag'/);
    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
  });
});
