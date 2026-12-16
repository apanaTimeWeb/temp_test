// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-seats-matrix (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERSEATSMATRIX_8_STATES } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/fixtures/manager-seats-matrix-8states.fixture.js';
import { createManagerSeatsMatrixHarness } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/harness/manager-seats-matrix.harness.js';
import { mapManagerSeatsMatrixListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix-rag.mapper.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixDatabaseUnavailableException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixTransactionFailedException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerSeatsMatrix unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSEATSMATRIX_8_STATES).length, 8);
    assert.equal(MANAGERSEATSMATRIX_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSeatsMatrixHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSeatsMatrixListToRag(MANAGERSEATSMATRIX_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-seats-matrix');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerSeatsMatrixValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_SEATS_MATRIX_VALIDATION_FAILED');

    const conflictErr = new ManagerSeatsMatrixConflictException();
    assert.equal(conflictErr.getStatus(), 409);
    assert.equal(conflictErr.errorCode, 'MANAGER_SEATS_MATRIX_CONFLICT');

    const notFoundErr = new ManagerSeatsMatrixNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_SEATS_MATRIX_NOT_FOUND');

    const dbErr = new ManagerSeatsMatrixDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_SEATS_MATRIX_DB_UNAVAILABLE');

    const txErr = new ManagerSeatsMatrixTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_SEATS_MATRIX_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'matrix-controllers/manager-seats-matrix-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'matrix-controllers/manager-seats-matrix-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'matrix-dto/manager-seats-matrix.dto.ts'),
      'utf8',
    );
    const sqlHelperSrc = readFileSync(
      resolve(MODULE_ROOT, 'matrix-repositories/manager-seats-matrix-base-sql.helper.ts'),
      'utf8',
    );
    const baseRepoSrc = readFileSync(
      resolve(MODULE_ROOT, 'matrix-repositories/manager-seats-matrix-base.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.match(cmdCtrl, /@Post\(\)/);
    assert.match(cmdCtrl, /@Post\('swap'\)/);
    assert.match(cmdCtrl, /@Patch\(':seatId'\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);
    assert.match(dtoSrc, /@Max\(3650\)/);

    assert.match(sqlHelperSrc, /sh\.library_id = s\.library_id/);
    assert.match(sqlHelperSrc, /s\.library_id = m\.library_id/);
    assert.match(sqlHelperSrc, /lk\.library_id = m\.library_id/);
    assert.match(baseRepoSrc, /targetSeat\.status !== 'FREE'/);
    assert.match(baseRepoSrc, /FOR UPDATE/);
  });
});
