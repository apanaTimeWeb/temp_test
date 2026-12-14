// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-seats-history (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERSEATSHISTORY_8_STATES } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-tests/fixtures/manager-seats-history-8states.fixture.js';
import { createManagerSeatsHistoryHarness } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-tests/harness/manager-seats-history.harness.js';
import { mapManagerSeatsHistoryListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history-rag.mapper.js';
import {
  ManagerSeatsHistoryDatabaseUnavailableException,
  ManagerSeatsHistoryTransactionFailedException,
  ManagerSeatsHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-exceptions/manager-seats-history.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerSeatsHistory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSEATSHISTORY_8_STATES).length, 8);
    assert.equal(MANAGERSEATSHISTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSeatsHistoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSeatsHistoryListToRag(MANAGERSEATSHISTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-seats-history');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerSeatsHistoryValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_SEATS_HISTORY_VALIDATION_FAILED');

    const dbErr = new ManagerSeatsHistoryDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_SEATS_HISTORY_DB_UNAVAILABLE');

    const txErr = new ManagerSeatsHistoryTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_SEATS_HISTORY_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const ctrlSrc = readFileSync(
      resolve(MODULE_ROOT, 'history-controllers/manager-seats-history.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'history-dto/manager-seats-history.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'history-repositories/manager-seats-history.repository.ts'),
      'utf8',
    );

    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(ctrlSrc, /query\.format === 'rag'/);
    assert.doesNotMatch(ctrlSrc, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(32\)/);

    assert.match(repoSrc, /s\.library_id = h\.library_id/);
    assert.match(repoSrc, /m\.library_id = h\.library_id/);
    assert.match(repoSrc, /sh\.library_id = h\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
  });
});
