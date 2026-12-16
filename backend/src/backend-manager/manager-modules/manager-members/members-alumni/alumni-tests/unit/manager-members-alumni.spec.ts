// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-members-alumni (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSALUMNI_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/fixtures/manager-members-alumni-8states.fixture.js';
import { createManagerMembersAlumniHarness } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/harness/manager-members-alumni.harness.js';
import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';
import {
  ManagerMembersAlumniDatabaseUnavailableException,
  ManagerMembersAlumniNotFoundException,
  ManagerMembersAlumniTransactionFailedException,
  ManagerMembersAlumniValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerMembersAlumni unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSALUMNI_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSALUMNI_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersAlumniHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersAlumniListToRag(MANAGERMEMBERSALUMNI_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-alumni');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerMembersAlumniValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_ALUMNI_VALIDATION_FAILED');

    const notFoundErr = new ManagerMembersAlumniNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_ALUMNI_NOT_FOUND');

    const dbErr = new ManagerMembersAlumniDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_ALUMNI_DB_UNAVAILABLE');

    const txErr = new ManagerMembersAlumniTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_ALUMNI_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'alumni-controllers/manager-members-alumni-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'alumni-controllers/manager-members-alumni-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'alumni-dto/manager-members-alumni.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'alumni-repositories/manager-members-alumni.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /@Delete\(':id'\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@Max\(1000000000\)/);
    assert.match(dtoSrc, /@MaxLength\(1000\)/);

    assert.match(repoSrc, /m\.library_id = a\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /deleteAlumniRecord/);
  });
});
