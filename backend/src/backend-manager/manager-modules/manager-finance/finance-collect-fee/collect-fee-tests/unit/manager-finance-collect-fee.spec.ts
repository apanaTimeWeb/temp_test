// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-finance-collect-fee (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCECOLLECTFEE_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/fixtures/manager-finance-collect-fee-8states.fixture.js';
import { createManagerFinanceCollectFeeHarness } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/harness/manager-finance-collect-fee.harness.js';
import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import {
  ManagerFinanceCollectFeeDatabaseUnavailableException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerFinanceCollectFee unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCECOLLECTFEE_8_STATES).length, 8);
    assert.equal(MANAGERFINANCECOLLECTFEE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceCollectFeeHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceCollectFeeListToRag(MANAGERFINANCECOLLECTFEE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-collect-fee');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerFinanceCollectFeeValidationException('Invalid libraryId');
    const dbErr = new ManagerFinanceCollectFeeDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, FOR UPDATE, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-services/manager-finance-collect-fee.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-repositories/manager-finance-collect-fee.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-controllers/manager-finance-collect-fee-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-controllers/manager-finance-collect-fee-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /p\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrlSrc, /ParseUUIDPipe/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
  });
});
