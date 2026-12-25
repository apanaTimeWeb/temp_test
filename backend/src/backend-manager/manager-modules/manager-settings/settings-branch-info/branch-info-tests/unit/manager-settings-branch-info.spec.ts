// RESPONSIBILITY: Behavioral unit tests for settings-branch-info isolation, revision+1, redacted audit/outbox, DTO widths, and RAG.
// FLOW: node/tsx test runner -> manager-settings-branch-info.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_BRANCH_INFO_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import {
  ManagerSettingsBranchInfoConflictException,
  ManagerSettingsBranchInfoDatabaseUnavailableException,
  ManagerSettingsBranchInfoForbiddenException,
  ManagerSettingsBranchInfoNotFoundException,
  ManagerSettingsBranchInfoTransactionFailedException,
  ManagerSettingsBranchInfoValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';
import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import { ManagerSettingsBranchInfoRepository } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info.repository.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';
import { MANAGERSETTINGSBRANCHINFO_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/fixtures/manager-settings-branch-info-8states.fixture.js';
import { createManagerSettingsBranchInfoHarness } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/harness/manager-settings-branch-info.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const ROW_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

const SAMPLE_ROW = {
  id: ROW_ID,
  branchId: BR_A,
  branchName: 'Main Branch',
  branchCode: 'MAIN',
  city: 'Jaipur',
  address: '123 Road',
  phone: '9999999999',
  email: 'info@lib.example',
  managerName: 'Amit',
  timingLabel: '6 AM - 10 PM',
  totalCapacity: 100,
  totalFloors: 2,
  libraryType: 'Study Library',
  supportPhone: '8888888888',
  supportEmail: 'help@lib.example',
  wifiSsid: 'LibWiFi',
  wifiPassword: 'SuperSecretPassword!1',
  wifiSecurity: 'WPA',
  wifiFrequency: '5 GHz',
  wifiInstructions: 'Ask desk',
  status: 'ACTIVE',
  timezone: 'Asia/Kolkata',
};

describe('ManagerSettingsBranchInfo behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, and empty totalPages=0 pagination', () => {
    assert.equal(Object.keys(MANAGERSETTINGSBRANCHINFO_8_STATES).length, 8);
    const harness = createManagerSettingsBranchInfoHarness();
    assert.equal(harness.buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(new ManagerSettingsBranchInfoValidationException().errorCode, 'MANAGER.BRANCH_INFO.VALIDATION_FAILED');
    assert.equal(new ManagerSettingsBranchInfoForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSettingsBranchInfoConflictException().getStatus(), 409);
    assert.equal(new ManagerSettingsBranchInfoNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSettingsBranchInfoDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSettingsBranchInfoTransactionFailedException().getStatus(), 500);
  });

  it('redacts Wi-Fi credentials, PII, address, managerName, and libraryId in RAG envelope', () => {
    const rag = mapManagerSettingsBranchInfoListToRag({
      success: true,
      data: { ...SAMPLE_ROW, libraryId: LIB_ID },
    }) as { format: string; data: { title: string; metadata: Record<string, unknown> } };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data.title, 'Main Branch');
    for (const key of ['wifiPassword', 'wifiSsid', 'wifiInstructions', 'supportEmail', 'supportPhone', 'email', 'phone', 'address', 'managerName', 'libraryId']) {
      assert.equal(key in rag.data.metadata, false);
    }
    assert.equal(rag.data.metadata.city, 'Jaipur');
  });

  it('rejects cross-branch GET/PATCH with 403 and enforces wifiPassword <= 120 PG width', async () => {
    const repo = new ManagerSettingsBranchInfoRepository();
    const fakeDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async (fn: (em: unknown) => unknown) => fn({ query: async () => [] }) };
    const service = new ManagerSettingsBranchInfoService(fakeDs as never, repo);

    await assert.rejects(
      () => service.getBranchInfo(LIB_ID, BR_B, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSettingsBranchInfoForbiddenException,
    );
    await assert.rejects(
      () => service.updateBranchInfo(LIB_ID, { branchId: BR_B, timingLabel: '7 AM - 9 PM' }, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSettingsBranchInfoForbiddenException,
    );

    const tooLongPwd = plainToInstance(UpdateManagerBranchInfoDto, { wifiPassword: 'p'.repeat(121) });
    assert.ok((await validate(tooLongPwd)).length > 0);
  });

  it('increments revision, writes redacted audit_logs (no raw wifiPassword), and emits registered outbox event', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSettingsBranchInfoRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('LEFT JOIN public.admin_branch_settings bs') || sql.includes('FROM public.admin_branch_settings bs')) return [SAMPLE_ROW];
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FOR UPDATE')) return [{ id: ROW_ID, branch_id: BR_A, timing_label: '6 AM - 10 PM', wifi_security: 'WPA', wifi_frequency: '5 GHz', revision: 1 }];
        if (sql.includes('UPDATE public.admin_branch_settings')) return [{ id: ROW_ID, revision: 2 }];
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => fn(fakeEm) };
    const service = new ManagerSettingsBranchInfoService(fakeDs as never, repo);

    const res = await service.updateBranchInfo(
      LIB_ID,
      { branchId: BR_A, wifiPassword: 'NewRawSecretPassword!', timingLabel: '<b>6 AM - 11 PM</b>' },
      { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' },
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.message, 'MANAGER.BRANCH_INFO.UPDATED');
    assert.equal(res.data.wifiPassword, null);
    assert.equal(res.data.hasWifiPassword, true);
    const creds = await service.getWifiCredentials(LIB_ID, BR_A, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.equal(creds.statusCode, 200);
    assert.equal(creds.data.wifiPassword, 'SuperSecretPassword!1');
    assert.equal(queries.some((q) => q.sql.includes('revision = revision + 1')), true);
    const auditQ = queries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditQ);
    assert.equal(JSON.stringify(auditQ.params).includes('NewRawSecretPassword!'), false);
    const auditNewVal = JSON.parse(String(auditQ.params[7])) as { revision: number; changedFields: string[]; wifiPasswordChanged: boolean };
    assert.equal(auditNewVal.wifiPasswordChanged, true);
    assert.equal(auditNewVal.revision, 2);
    const outboxQ = queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outboxQ);
    assert.equal(outboxQ.params.includes(MANAGER_BRANCH_INFO_EVENTS.UPDATED), true);
    const outboxPayload = JSON.parse(String(outboxQ.params[4])) as { wifiPasswordChanged: boolean };
    assert.equal(outboxPayload.wifiPasswordChanged, true);
    assert.equal(JSON.stringify(outboxQ.params).includes('NewRawSecretPassword!'), false);
  });
});
