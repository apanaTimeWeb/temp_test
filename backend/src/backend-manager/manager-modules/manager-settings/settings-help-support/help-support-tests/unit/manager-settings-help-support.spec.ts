// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-settings-help-support (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { MANAGERSETTINGSHELPSUPPORT_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/fixtures/manager-settings-help-support-8states.fixture.js';
import { createManagerSettingsHelpSupportHarness } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/harness/manager-settings-help-support.harness.js';
import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import {
  ManagerSettingsHelpSupportDatabaseUnavailableException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportTransactionFailedException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/backend-manager/manager-modules/manager-settings/settings-help-support',
);

describe('ManagerSettingsHelpSupport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSETTINGSHELPSUPPORT_8_STATES).length, 8);
    assert.equal(MANAGERSETTINGSHELPSUPPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSettingsHelpSupportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSettingsHelpSupportListToRag(MANAGERSETTINGSHELPSUPPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-settings-help-support');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerSettingsHelpSupportValidationException('Invalid');
    const notFoundErr = new ManagerSettingsHelpSupportNotFoundException('Missing');
    const dbErr = new ManagerSettingsHelpSupportDatabaseUnavailableException();
    const txErr = new ManagerSettingsHelpSupportTransactionFailedException();

    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_SUPPORT_VALIDATION_FAILED');
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_SUPPORT_NOT_FOUND');
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_SUPPORT_DB_UNAVAILABLE');
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_SUPPORT_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and paginated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'help-support-controllers/manager-settings-help-support-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'help-support-controllers/manager-settings-help-support-command.controller.ts'),
      'utf8',
    );
    const dto = readFileSync(
      resolve(MODULE_ROOT, 'help-support-dto/manager-settings-help-support.dto.ts'),
      'utf8',
    );
    const repo = readFileSync(
      resolve(MODULE_ROOT, 'help-support-repositories/manager-settings-help-support.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.equal(queryCtrl.includes("'x-library-id'"), false);
    assert.equal(cmdCtrl.includes("'x-library-id'"), false);
    assert.match(queryCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(dto, /format\?: 'json' \| 'rag'/);
    assert.match(dto, /@MaxLength\(/);
    assert.equal(repo.includes('Math.random()'), false);
    assert.match(repo, /COUNT\(\*\)::int AS total/);
    assert.match(repo, /LIMIT \$\$\{/);
  });
});
