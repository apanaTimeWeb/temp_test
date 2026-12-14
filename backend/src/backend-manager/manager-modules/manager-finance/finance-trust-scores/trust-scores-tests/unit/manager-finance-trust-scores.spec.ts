// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-finance-trust-scores (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCETRUSTSCORES_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-tests/fixtures/manager-finance-trust-scores-8states.fixture.js';
import { createManagerFinanceTrustScoresHarness } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-tests/harness/manager-finance-trust-scores.harness.js';
import { mapManagerFinanceTrustScoresListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores-rag.mapper.js';
import {
  ManagerFinanceTrustScoresDatabaseUnavailableException,
  ManagerFinanceTrustScoresNotFoundException,
  ManagerFinanceTrustScoresTransactionFailedException,
  ManagerFinanceTrustScoresValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerFinanceTrustScores unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCETRUSTSCORES_8_STATES).length, 8);
    assert.equal(MANAGERFINANCETRUSTSCORES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceTrustScoresHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceTrustScoresListToRag(MANAGERFINANCETRUSTSCORES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-trust-scores');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerFinanceTrustScoresValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_TRUST_SCORES_VALIDATION_FAILED');

    const notFoundErr = new ManagerFinanceTrustScoresNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_TRUST_SCORES_NOT_FOUND');

    const dbErr = new ManagerFinanceTrustScoresDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_TRUST_SCORES_DB_UNAVAILABLE');

    const txErr = new ManagerFinanceTrustScoresTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_TRUST_SCORES_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const ctrlSrc = readFileSync(
      resolve(MODULE_ROOT, 'trust-scores-controllers/manager-finance-trust-scores.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'trust-scores-dto/manager-finance-trust-scores.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'trust-scores-repositories/manager-finance-trust-scores.repository.ts'),
      'utf8',
    );

    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(ctrlSrc, /query\.format === 'rag'/);
    assert.doesNotMatch(ctrlSrc, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(32\)/);

    assert.match(repoSrc, /AND m\.library_id = t\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
  });
});
