// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-lockers-management (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERLOCKERSMANAGEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/fixtures/manager-lockers-management-8states.fixture.js';
import { createManagerLockersManagementHarness } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/harness/manager-lockers-management.harness.js';
import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';
import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementDatabaseUnavailableException,
  ManagerLockersManagementNotFoundException,
  ManagerLockersManagementTransactionFailedException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerLockersManagement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERLOCKERSMANAGEMENT_8_STATES).length, 8);
    assert.equal(MANAGERLOCKERSMANAGEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerLockersManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerLockersManagementListToRag(MANAGERLOCKERSMANAGEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-lockers-management');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerLockersManagementValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_LOCKERS_VALIDATION_FAILED');

    const conflictErr = new ManagerLockersManagementConflictException();
    assert.equal(conflictErr.getStatus(), 409);
    assert.equal(conflictErr.errorCode, 'MANAGER_LOCKERS_CONFLICT');

    const notFoundErr = new ManagerLockersManagementNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_LOCKERS_NOT_FOUND');

    const dbErr = new ManagerLockersManagementDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_LOCKERS_DB_UNAVAILABLE');

    const txErr = new ManagerLockersManagementTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_LOCKERS_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'management-controllers/manager-lockers-management-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'management-controllers/manager-lockers-management-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'management-dto/manager-lockers-management.dto.ts'),
      'utf8',
    );
    const baseRepoSrc = readFileSync(
      resolve(MODULE_ROOT, 'management-repositories/manager-lockers-management-base.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(queryCtrl, /@Get\('member-options'\)/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.match(cmdCtrl, /@Post\(\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@Max\(1000000000\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);

    assert.match(baseRepoSrc, /m\.library_id = l\.library_id/);
    assert.match(baseRepoSrc, /s\.library_id = l\.library_id/);
    assert.match(baseRepoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(baseRepoSrc, /Member already has an allotted locker/);
    assert.match(baseRepoSrc, /locker\.status !== 'FREE'/);
    assert.match(baseRepoSrc, /FOR UPDATE/);
  });
});
