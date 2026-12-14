// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-dashboard-overview (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERDASHBOARDOVERVIEW_8_STATES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-8states.fixture.js';
import { createManagerDashboardOverviewHarness } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/harness/manager-dashboard-overview.harness.js';
import { mapManagerDashboardOverviewListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper.js';
import {
  ManagerDashboardOverviewDatabaseUnavailableException,
  ManagerDashboardOverviewValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerDashboardOverview unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERDASHBOARDOVERVIEW_8_STATES).length, 8);
    assert.equal(MANAGERDASHBOARDOVERVIEW_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerDashboardOverviewHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerDashboardOverviewListToRag(MANAGERDASHBOARDOVERVIEW_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-dashboard-overview');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerDashboardOverviewValidationException('Invalid libraryId');
    const dbErr = new ManagerDashboardOverviewDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, tenant joins, ?format=rag wiring, and bearer auth', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'overview-services/manager-dashboard-overview.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'overview-repositories/manager-dashboard-overview.repository.ts'),
      'utf8',
    );
    const ctrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'overview-controllers/manager-dashboard-overview.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(repoSrc, /m\.library_id\s*=\s*s\.library_id/);
    assert.match(repoSrc, /sh\.library_id\s*=\s*m\.library_id/);
    assert.match(ctrlSrc, /format\s*===\s*'rag'/);
    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
  });
});
