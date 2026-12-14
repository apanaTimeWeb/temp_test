// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-finance-renewals (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCERENEWALS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/fixtures/manager-finance-renewals-8states.fixture.js';
import { createManagerFinanceRenewalsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/harness/manager-finance-renewals.harness.js';
import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';
import {
  ManagerFinanceRenewalsDatabaseUnavailableException,
  ManagerFinanceRenewalsNotFoundException,
  ManagerFinanceRenewalsTransactionFailedException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerFinanceRenewals unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCERENEWALS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCERENEWALS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceRenewalsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceRenewalsListToRag(MANAGERFINANCERENEWALS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-renewals');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerFinanceRenewalsValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_RENEWALS_VALIDATION_FAILED');

    const notFoundErr = new ManagerFinanceRenewalsNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_RENEWALS_NOT_FOUND');

    const dbErr = new ManagerFinanceRenewalsDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_RENEWALS_DB_UNAVAILABLE');

    const txErr = new ManagerFinanceRenewalsTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_RENEWALS_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'renewals-controllers/manager-finance-renewals-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'renewals-controllers/manager-finance-renewals-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'renewals-dto/manager-finance-renewals.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'renewals-repositories/manager-finance-renewals.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@Max\(1000000000\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);

    assert.match(repoSrc, /p\.library_id = m\.library_id/);
    assert.match(repoSrc, /sh\.library_id = m\.library_id/);
    assert.match(repoSrc, /s\.library_id = m\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.doesNotMatch(repoSrc, /Math\.random/);
  });
});
