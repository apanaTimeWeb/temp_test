// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-finance-fines-payments (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCEFINESPAYMENTS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/fixtures/manager-finance-fines-payments-8states.fixture.js';
import { createManagerFinanceFinesPaymentsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/harness/manager-finance-fines-payments.harness.js';
import { mapManagerFinanceFinesPaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments-rag.mapper.js';
import {
  ManagerFinanceFinesPaymentsDatabaseUnavailableException,
  ManagerFinanceFinesPaymentsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerFinanceFinesPayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCEFINESPAYMENTS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCEFINESPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceFinesPaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceFinesPaymentsListToRag(MANAGERFINANCEFINESPAYMENTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-fines-payments');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerFinanceFinesPaymentsValidationException('Invalid libraryId');
    const dbErr = new ManagerFinanceFinesPaymentsDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, FOR UPDATE, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'fines-payments-services/manager-finance-fines-payments.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'fines-payments-repositories/manager-finance-fines-payments.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'fines-payments-controllers/manager-finance-fines-payments-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'fines-payments-controllers/manager-finance-fines-payments-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /m\.library_id\s*=\s*f\.library_id/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
