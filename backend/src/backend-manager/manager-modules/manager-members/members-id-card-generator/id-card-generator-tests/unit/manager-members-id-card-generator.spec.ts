// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-members-id-card-generator (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSIDCARDGENERATOR_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/fixtures/manager-members-id-card-generator-8states.fixture.js';
import { createManagerMembersIdCardGeneratorHarness } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/harness/manager-members-id-card-generator.harness.js';
import { mapManagerMembersIdCardGeneratorListToRag } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator-rag.mapper.js';
import {
  ManagerMembersIdCardDatabaseUnavailableException,
  ManagerMembersIdCardNotFoundException,
  ManagerMembersIdCardTransactionFailedException,
  ManagerMembersIdCardValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerMembersIdCardGenerator unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSIDCARDGENERATOR_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSIDCARDGENERATOR_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersIdCardGeneratorHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersIdCardGeneratorListToRag(MANAGERMEMBERSIDCARDGENERATOR_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-id-card-generator');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerMembersIdCardValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_ID_CARD_VALIDATION_FAILED');

    const notFoundErr = new ManagerMembersIdCardNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_ID_CARD_NOT_FOUND');

    const dbErr = new ManagerMembersIdCardDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_ID_CARD_DB_UNAVAILABLE');

    const txErr = new ManagerMembersIdCardTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_ID_CARD_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'id-card-generator-controllers/manager-members-id-card-generator-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'id-card-generator-controllers/manager-members-id-card-generator-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'id-card-generator-dto/manager-members-id-card-generator.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'id-card-generator-repositories/manager-members-id-card-generator.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(64\)/);

    assert.match(repoSrc, /m\.library_id = c\.library_id/);
    assert.match(repoSrc, /sh\.library_id = c\.library_id/);
    assert.match(repoSrc, /s\.library_id = c\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.doesNotMatch(repoSrc, /Math\.random/);
  });
});
