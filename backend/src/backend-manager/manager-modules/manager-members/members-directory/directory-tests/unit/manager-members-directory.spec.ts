// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-members-directory (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSDIRECTORY_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-8states.fixture.js';
import { createManagerMembersDirectoryHarness } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/harness/manager-members-directory.harness.js';
import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';
import {
  ManagerMembersDirectoryDatabaseUnavailableException,
  ManagerMembersDirectoryNotFoundException,
  ManagerMembersDirectoryTransactionFailedException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerMembersDirectory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSDIRECTORY_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSDIRECTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersDirectoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersDirectoryListToRag(MANAGERMEMBERSDIRECTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-directory');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerMembersDirectoryValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_MEMBERS_DIR_VALIDATION_FAILED');

    const notFoundErr = new ManagerMembersDirectoryNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_MEMBERS_DIR_NOT_FOUND');

    const dbErr = new ManagerMembersDirectoryDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_MEMBERS_DIR_DB_UNAVAILABLE');

    const txErr = new ManagerMembersDirectoryTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_MEMBERS_DIR_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'directory-controllers/manager-members-directory-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'directory-controllers/manager-members-directory-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'directory-dto/manager-members-directory.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'directory-repositories/manager-members-directory.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(queryCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(120\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);

    assert.match(repoSrc, /s\.library_id = m\.library_id/);
    assert.match(repoSrc, /sh\.library_id = m\.library_id/);
    assert.match(repoSrc, /lk\.library_id = m\.library_id/);
    assert.match(repoSrc, /ref\.library_id = m\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
  });
});
