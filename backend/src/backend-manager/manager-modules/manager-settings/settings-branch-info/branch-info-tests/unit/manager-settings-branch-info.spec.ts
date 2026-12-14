// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-settings-branch-info (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { MANAGERSETTINGSBRANCHINFO_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/fixtures/manager-settings-branch-info-8states.fixture.js';
import { createManagerSettingsBranchInfoHarness } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/harness/manager-settings-branch-info.harness.js';
import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import {
  ManagerSettingsBranchInfoDatabaseUnavailableException,
  ManagerSettingsBranchInfoNotFoundException,
  ManagerSettingsBranchInfoTransactionFailedException,
  ManagerSettingsBranchInfoValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/backend-manager/manager-modules/manager-settings/settings-branch-info',
);

describe('ManagerSettingsBranchInfo unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSETTINGSBRANCHINFO_8_STATES).length, 8);
    assert.equal(MANAGERSETTINGSBRANCHINFO_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSettingsBranchInfoHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSettingsBranchInfoListToRag([
      {
        ...MANAGERSETTINGSBRANCHINFO_8_STATES.populated.items[0],
        supportEmail: 'help@branch.example',
        supportPhone: '+919999999999',
        wifiPassword: 'secret-wifi-password',
      },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-settings-branch-info');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('supportEmail' in rag[0].metadata, false);
    assert.equal('supportPhone' in rag[0].metadata, false);
    assert.equal('wifiPassword' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerSettingsBranchInfoValidationException('Invalid');
    const notFoundErr = new ManagerSettingsBranchInfoNotFoundException('Missing');
    const dbErr = new ManagerSettingsBranchInfoDatabaseUnavailableException();
    const txErr = new ManagerSettingsBranchInfoTransactionFailedException();

    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_BRANCH_INFO_VALIDATION_FAILED');
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_BRANCH_INFO_NOT_FOUND');
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_BRANCH_INFO_DB_UNAVAILABLE');
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_BRANCH_INFO_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'branch-info-controllers/manager-settings-branch-info-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'branch-info-controllers/manager-settings-branch-info-command.controller.ts'),
      'utf8',
    );
    const dto = readFileSync(
      resolve(MODULE_ROOT, 'branch-info-dto/manager-settings-branch-info.dto.ts'),
      'utf8',
    );
    const repo = readFileSync(
      resolve(MODULE_ROOT, 'branch-info-repositories/manager-settings-branch-info.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.equal(queryCtrl.includes("'x-library-id'"), false);
    assert.equal(cmdCtrl.includes("'x-library-id'"), false);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(dto, /format\?: 'json' \| 'rag'/);
    assert.match(dto, /@MaxLength\(/);
    assert.match(repo, /b\.library_id = bs\.library_id/);
    assert.match(repo, /FOR UPDATE/);
  });
});
