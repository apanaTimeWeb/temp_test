// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-settings-security (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { MANAGERSETTINGSSECURITY_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/fixtures/manager-settings-security-8states.fixture.js';
import { createManagerSettingsSecurityHarness } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/harness/manager-settings-security.harness.js';
import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import {
  ManagerSettingsSecurityDatabaseUnavailableException,
  ManagerSettingsSecurityTransactionFailedException,
  ManagerSettingsSecurityValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/backend-manager/manager-modules/manager-settings/settings-security',
);

describe('ManagerSettingsSecurity unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(MANAGERSETTINGSSECURITY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSettingsSecurityHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSettingsSecurityListToRag(MANAGERSETTINGSSECURITY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-settings-security');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerSettingsSecurityValidationException('Invalid');
    const dbErr = new ManagerSettingsSecurityDatabaseUnavailableException();
    const txErr = new ManagerSettingsSecurityTransactionFailedException();

    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_SECURITY_VALIDATION_FAILED');
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_SECURITY_DB_UNAVAILABLE');
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_SECURITY_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, service, and repository contracts without runtime DDL', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'security-controllers/manager-settings-security-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'security-controllers/manager-settings-security-command.controller.ts'),
      'utf8',
    );
    const dto = readFileSync(
      resolve(MODULE_ROOT, 'security-dto/manager-settings-security.dto.ts'),
      'utf8',
    );
    const svc = readFileSync(
      resolve(MODULE_ROOT, 'security-services/manager-settings-security.service.ts'),
      'utf8',
    );
    const repo = readFileSync(
      resolve(MODULE_ROOT, 'security-repositories/manager-settings-security.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.equal(queryCtrl.includes("'x-library-id'"), false);
    assert.equal(cmdCtrl.includes("'x-library-id'"), false);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(cmdCtrl, /ChangeManagerPasswordDto/);
    assert.match(dto, /format\?: 'json' \| 'rag'/);
    assert.match(dto, /export class ChangeManagerPasswordDto/);
    assert.equal(svc.includes('ALTER TABLE'), false);
    assert.match(repo, /FOR UPDATE/);
    assert.match(repo, /lockUserForPasswordUpdate/);
    assert.match(repo, /updateUserPassword/);
    assert.match(repo, /revokeSession/);
    assert.match(repo, /revokeOtherSessions/);
    assert.match(repo, /user_sessions/);
    assert.match(repo, /user_mfa_enrollments/);
    assert.match(repo, /user_login_attempts/);
    assert.match(cmdCtrl, /sessions\/:sessionId/);
    assert.match(cmdCtrl, /sessions\/revoke-others/);
  });
});
