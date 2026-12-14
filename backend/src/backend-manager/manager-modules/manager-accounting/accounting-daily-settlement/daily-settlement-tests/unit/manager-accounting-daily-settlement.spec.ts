// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-accounting-daily-settlement (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/manager-accounting-daily-settlement-8states.fixture.js';
import { createManagerAccountingDailySettlementHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/harness/manager-accounting-daily-settlement.harness.js';
import { mapManagerAccountingDailySettlementListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.js';
import {
  ManagerAccountingDailySettlementDatabaseUnavailableException,
  ManagerAccountingDailySettlementValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';

const MODULE_ROOT = path.resolve(
  import.meta.dirname,
  '../..',
);

describe('ManagerAccountingDailySettlement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    assert.equal(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAccountingDailySettlementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAccountingDailySettlementListToRag(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-accounting-daily-settlement');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAccountingDailySettlementValidationException('Invalid libraryId');
    const dbErr = new ManagerAccountingDailySettlementDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-settlement-services/manager-accounting-daily-settlement.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts'),
      'utf8',
    );
    const baseRepoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'daily-settlement-controllers/manager-accounting-daily-settlement-query.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.equal(/dto\.managerId\s*\?\?\s*randomUUID/.test(repoSrc), false);
    assert.match(baseRepoSrc, /COUNT\(\*\)::int AS total/);
    assert.match(baseRepoSrc, /getSettlementById/);
    assert.match(baseRepoSrc, /LIMIT\s+\$\$\{params\.length \+ 1\}::int\s+OFFSET\s+\$\$\{params\.length \+ 2\}::int/);
    assert.match(repoSrc, /getSettlementById/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
  });
});
