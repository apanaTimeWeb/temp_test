// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-members-group-admission (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSGROUPADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/fixtures/manager-members-group-admission-8states.fixture.js';
import { createManagerMembersGroupAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/harness/manager-members-group-admission.harness.js';
import { mapManagerMembersGroupAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission-rag.mapper.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionDatabaseUnavailableException,
  ManagerGroupAdmissionNotFoundException,
  ManagerGroupAdmissionTransactionFailedException,
  ManagerGroupAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerMembersGroupAdmission unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSGROUPADMISSION_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSGROUPADMISSION_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersGroupAdmissionHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersGroupAdmissionListToRag(MANAGERMEMBERSGROUPADMISSION_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-group-admission');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerGroupAdmissionValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_GROUP_ADMISSION_VALIDATION_FAILED');

    const conflictErr = new ManagerGroupAdmissionConflictException();
    assert.equal(conflictErr.getStatus(), 409);
    assert.equal(conflictErr.errorCode, 'MANAGER_GROUP_ADMISSION_CONFLICT');

    const notFoundErr = new ManagerGroupAdmissionNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_GROUP_ADMISSION_NOT_FOUND');

    const dbErr = new ManagerGroupAdmissionDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_GROUP_ADMISSION_DB_UNAVAILABLE');

    const txErr = new ManagerGroupAdmissionTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_GROUP_ADMISSION_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'group-admission-controllers/manager-members-group-admission-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'group-admission-controllers/manager-members-group-admission-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'group-admission-dto/manager-members-group-admission.dto.ts'),
      'utf8',
    );
    const midRepoSrc = readFileSync(
      resolve(MODULE_ROOT, 'group-admission-repositories/manager-members-group-admission-mid.repository.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'group-admission-repositories/manager-members-group-admission.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(queryCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@ArrayMaxSize\(100\)/);
    assert.match(dtoSrc, /@Max\(1000000000\)/);

    assert.match(midRepoSrc, /COUNT\(\*\)::int AS total/);
    assert.doesNotMatch(repoSrc, /Math\.random/);
  });
});
