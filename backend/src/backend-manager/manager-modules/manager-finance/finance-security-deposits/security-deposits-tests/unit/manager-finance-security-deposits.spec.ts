// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-finance-security-deposits (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/fixtures/manager-finance-security-deposits-8states.fixture.js';
import { createManagerFinanceSecurityDepositsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/harness/manager-finance-security-deposits.harness.js';
import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';
import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsDatabaseUnavailableException,
  ManagerFinanceSecurityDepositsNotFoundException,
  ManagerFinanceSecurityDepositsTransactionFailedException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerFinanceSecurityDeposits unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCESECURITYDEPOSITS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceSecurityDepositsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceSecurityDepositsListToRag(MANAGERFINANCESECURITYDEPOSITS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-security-deposits');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerFinanceSecurityDepositsValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_DEPOSITS_VALIDATION_FAILED');

    const conflictErr = new ManagerFinanceSecurityDepositsConflictException();
    assert.equal(conflictErr.getStatus(), 409);
    assert.equal(conflictErr.errorCode, 'MANAGER_DEPOSITS_CONFLICT');

    const notFoundErr = new ManagerFinanceSecurityDepositsNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_DEPOSITS_NOT_FOUND');

    const dbErr = new ManagerFinanceSecurityDepositsDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_DEPOSITS_DB_UNAVAILABLE');

    const txErr = new ManagerFinanceSecurityDepositsTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_DEPOSITS_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'security-deposits-controllers/manager-finance-security-deposits-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'security-deposits-controllers/manager-finance-security-deposits-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'security-deposits-dto/manager-finance-security-deposits.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'security-deposits-repositories/manager-finance-security-deposits.repository.ts'),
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

    assert.match(repoSrc, /AND m\.library_id = d\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.doesNotMatch(repoSrc, /Math\.random/);
  });
});
