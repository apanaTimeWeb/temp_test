// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-general (GET no auto-write, safe JSONB parse, Rule 50 events, PG error map, secret-free RAG, 8-state mock catalog).
// FLOW: node --test -> SuperadminSettingsGeneralService / helpers / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SETTINGS_GENERAL_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-events.constants.js';
import {
  SuperadminSettingsGeneralConflictException,
  SuperadminSettingsGeneralValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import { mapGeneralSettingsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-mappers/superadmin-settings-general-rag.mapper.js';
import {
  appendGeneralAuditAndOutbox,
  mapGeneralPgError,
  parseJsonObject,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-helpers.js';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';
import {
  GENERAL_MOCK_ACTOR,
  GENERAL_MOCK_RECORD,
  GENERAL_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-tests/fixtures/superadmin-settings-general-mock-scenarios.js';
import type {
  SettingsGeneralRepositoryPort,
  SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

function createPortDouble(
  initial: SuperadminSettingsGeneralRecord | null = null,
  liveDb = false,
): SettingsGeneralRepositoryPort & { saveCalls: number } {
  let state = initial;
  const double: SettingsGeneralRepositoryPort & { saveCalls: number } = {
    saveCalls: 0,
    hasLiveDatabase: () => liveDb,
    async getGeneralAsync() {
      return state;
    },
    async saveGeneralAsync(next) {
      double.saveCalls += 1;
      state = next;
      return next;
    },
  };
  return double;
}

test('settings-general validates all domains, updates config, and resets defaults', async () => {
  const service = new SuperadminSettingsGeneralService(createPortDouble(null));

  const updated = await service.updateGeneral(GENERAL_MOCK_ACTOR, {
    platformName: 'LibraryOS Enterprise',
    supportEmail: 'help@libraryos.in',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata',
    defaultLanguage: 'hi',
  });
  assert.equal(updated.generalConfig.defaultLanguage, 'hi');

  const fetched = await service.getGeneral(GENERAL_MOCK_ACTOR);
  assert.equal(fetched.generalConfig.platformName, 'LibraryOS Enterprise');

  const nestedUpdate = await service.updateGeneral(GENERAL_MOCK_ACTOR, {
    generalConfig: updated.generalConfig,
    branchDefaults: { defaultMemberCapacity: 750, openingTime: '07:00', closingTime: '22:00' },
  });
  assert.equal(nestedUpdate.branchDefaults.defaultMemberCapacity, 750);

  const reset = await service.resetGeneral(GENERAL_MOCK_ACTOR);
  assert.equal(reset.generalConfig.defaultLanguage, 'en');
  assert.equal(reset.maintenance.emergencyBypassKey, '');
});

test('settings-general GET never auto-writes even with live DB and fails closed without DataSource', async () => {
  const livePort = createPortDouble(null, true);
  const emptyService = new SuperadminSettingsGeneralService(livePort);
  await assert.rejects(() => emptyService.getGeneral(GENERAL_MOCK_ACTOR), /No general settings/i);
  assert.equal(livePort.saveCalls, 0);

  const unseededService = new SuperadminSettingsGeneralService(new SuperadminSettingsGeneralReadRepository());
  await assert.rejects(() => unseededService.getGeneral(GENERAL_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('settings-general rejects invalid payload, nested validation failure, and unauthorized actor', async () => {
  const service = new SuperadminSettingsGeneralService(createPortDouble(null));

  await assert.rejects(
    () =>
      service.updateGeneral(GENERAL_MOCK_ACTOR, {
        platformName: 'LibraryOS',
        supportEmail: 'not-an-email',
        currency: 'INR (₹)',
        timezone: 'Asia/Kolkata',
      }),
    (err: unknown) => err instanceof SuperadminSettingsGeneralValidationException,
  );

  await assert.rejects(
    () =>
      service.updateGeneral(GENERAL_MOCK_ACTOR, {
        generalConfig: {
          platformName: 'LibraryOS',
          supportEmail: 'help@libraryos.in',
          currency: 'INR (₹)',
          timezone: 'Asia/Kolkata',
          defaultLanguage: 'en',
        },
        securityPolicy: { minPasswordLength: 3 },
      }),
    (err: unknown) => err instanceof SuperadminSettingsGeneralValidationException,
  );

  await assert.rejects(
    () => service.getGeneral({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('settings-general helpers handle corrupt JSONB, emit Rule 50 events, map PG errors, and exclude secrets from RAG', async () => {
  assert.deepEqual(parseJsonObject('{broken-json'), {});
  assert.deepEqual(parseJsonObject('["array"]'), {});
  assert.deepEqual(parseJsonObject('{"ok":true}'), { ok: true });

  assert.throws(
    () => mapGeneralPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsGeneralConflictException,
  );
  assert.throws(
    () => mapGeneralPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsGeneralValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendGeneralAuditAndOutbox(
    { async query(sql, params) { captured.push({ sql, params }); return []; } },
    'RESET',
    { actorId: GENERAL_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN', requestId: GENERAL_MOCK_ACTOR.requestId, ipAddress: '127.0.0.1' },
    GENERAL_MOCK_RECORD,
  );
  assert.ok(captured.find((q) => q.sql.includes('public.audit_logs'))?.sql.includes('$5::text'));
  assert.equal(captured.find((q) => q.sql.includes('public.outbox_events'))?.params?.[2], SUPERADMIN_SETTINGS_GENERAL_EVENTS.RESET);

  const rag = mapGeneralSettingsToRagMarkdown({
    ...GENERAL_MOCK_RECORD,
    generalConfig: { ...GENERAL_MOCK_RECORD.generalConfig, platformName: 'LibOS\n|injected' },
  });
  assert.equal(rag.format, 'rag');
  assert.ok(!rag.markdown.includes('top-secret-bypass-key'));
  assert.equal(rag.data.maintenance?.emergencyBypassKey, '[redacted]');
  assert.equal(rag.data.generalConfig.supportPhone, '[redacted]');
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(Object.keys(GENERAL_MOCK_SCENARIOS).length, 8);
});

test('settings-general maps nested driverError.code and redacts whitelistedIps in RAG data', () => {
  assert.throws(
    () => mapGeneralPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsGeneralConflictException,
  );
  const rag = mapGeneralSettingsToRagMarkdown({
    ...GENERAL_MOCK_RECORD,
    maintenance: { ...GENERAL_MOCK_RECORD.maintenance, whitelistedIps: '203.0.113.1' },
  });
  assert.equal(rag.data.maintenance?.whitelistedIps, '[redacted]');
});
