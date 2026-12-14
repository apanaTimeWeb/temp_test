// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-finance-auto-suspend (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCEAUTOSUSPEND_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/fixtures/manager-finance-auto-suspend-8states.fixture.js';
import { createManagerFinanceAutoSuspendHarness } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/harness/manager-finance-auto-suspend.harness.js';
import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import {
  ManagerFinanceAutoSuspendDatabaseUnavailableException,
  ManagerFinanceAutoSuspendValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerFinanceAutoSuspend unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCEAUTOSUSPEND_8_STATES).length, 8);
    assert.equal(MANAGERFINANCEAUTOSUSPEND_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceAutoSuspendHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceAutoSuspendListToRag(MANAGERFINANCEAUTOSUSPEND_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerFinanceAutoSuspendValidationException('Invalid libraryId');
    const dbErr = new ManagerFinanceAutoSuspendDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, FOR UPDATE, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'auto-suspend-services/manager-finance-auto-suspend.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'auto-suspend-repositories/manager-finance-auto-suspend.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'auto-suspend-controllers/manager-finance-auto-suspend-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'auto-suspend-controllers/manager-finance-auto-suspend-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /s\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
