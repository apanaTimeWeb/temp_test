// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-accounting-expenses (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGEXPENSES_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/fixtures/manager-accounting-expenses-8states.fixture.js';
import { createManagerAccountingExpensesHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/harness/manager-accounting-expenses.harness.js';
import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';
import {
  ManagerAccountingExpensesDatabaseUnavailableException,
  ManagerAccountingExpensesValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerAccountingExpenses unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGEXPENSES_8_STATES).length, 8);
    assert.equal(MANAGERACCOUNTINGEXPENSES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAccountingExpensesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAccountingExpensesListToRag(MANAGERACCOUNTINGEXPENSES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-accounting-expenses');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerAccountingExpensesValidationException('Invalid libraryId');
    const dbErr = new ManagerAccountingExpensesDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'expenses-services/manager-accounting-expenses.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'expenses-repositories/manager-accounting-expenses.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'expenses-controllers/manager-accounting-expenses-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'expenses-controllers/manager-accounting-expenses-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
