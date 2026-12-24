// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-library-configuration (GET no auto-write, dead ternary fix, Rule 50 event, PG error map, masked RAG, 8-state mock catalog).
// FLOW: node --test -> SuperadminSettingsLibraryConfigurationService / helpers / repo / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-events.constants.js';
import {
  SuperadminSettingsLibraryConfigurationConflictException,
  SuperadminSettingsLibraryConfigurationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import { mapLibraryConfigToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-mappers/superadmin-settings-library-configuration-rag.mapper.js';
import {
  appendLibraryConfigAuditAndOutbox,
  mapLibraryConfigPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-helpers.js';
import { SuperadminSettingsLibraryConfigurationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';
import {
  LIBRARY_CONFIG_MOCK_ACTOR,
  LIBRARY_CONFIG_MOCK_RECORD,
  LIBRARY_CONFIG_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-tests/fixtures/superadmin-settings-library-configuration-mock-scenarios.js';
import type {
  LibraryConfigurationRepositoryPort,
  SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

function createPortDouble(
  initial: SuperadminLibraryConfigurationDefaultsRecord | null = null,
  connected = true,
  liveDb = false,
): LibraryConfigurationRepositoryPort & { saveCalls: number } {
  let state = initial;
  const double: LibraryConfigurationRepositoryPort & { saveCalls: number } = {
    saveCalls: 0,
    hasLiveDatabase: () => liveDb,
    async getDefaultsAsync() {
      return state;
    },
    async saveDefaultsAsync(next) {
      double.saveCalls += 1;
      state = next;
      return next;
    },
    async checkNotificationReadinessAsync() {
      return {
        connected: connected && Boolean(state?.notificationsEnabled ?? connected),
        activeProvidersCount: connected ? 1 : 0,
        channel: state?.notificationChannel ?? 'EMAIL',
      };
    },
  };
  return double;
}

test('settings-library-configuration validates, persists defaults + logos/QR, and checks notification readiness', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null, true));

  const updated = await service.updateDefaults(LIBRARY_CONFIG_MOCK_ACTOR, {
    appName: 'LibraryOS',
    primaryColor: '#2563EB',
    secondaryColor: '#FACC15',
    logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
    logoFileName: 'logo.png',
    gracePeriod: 10,
    penaltyPerDay: 25,
    enableLateFees: true,
    daysBefore: 15,
    enableAutoSuspend: true,
    enableAutoRestore: true,
    upiId: 'libraryos@icici',
    upiQrUrl: 'data:image/png;base64,iVBORw0KGgo=',
    upiQrFileName: 'qr.png',
    acceptCash: true,
    acceptUpi: true,
    acceptCard: true,
    acceptBank: false,
    notificationsEnabled: true,
    notificationChannel: 'WHATSAPP',
    notificationSenderId: 'LIBRARY_WA',
    libraryName: 'Standard Library',
    libraryTimezone: 'Asia/Kolkata',
    libraryCurrency: 'INR',
  });
  assert.equal(updated.gracePeriod, 10);
  assert.equal(updated.notificationChannel, 'WHATSAPP');
  assert.equal(updated.logoFileName, 'logo.png');

  const fetched = await service.getDefaults(LIBRARY_CONFIG_MOCK_ACTOR);
  assert.equal(fetched.libraryName, 'Standard Library');

  const conn = await service.testNotificationConnection(LIBRARY_CONFIG_MOCK_ACTOR);
  assert.equal(conn.data.connected, true);
  assert.equal(conn.data.channel, 'WHATSAPP');
});

test('settings-library-configuration GET never auto-writes even with live DB and fails closed without DataSource', async () => {
  const livePort = createPortDouble(null, false, true);
  const emptyService = new SuperadminSettingsLibraryConfigurationService(livePort);
  await assert.rejects(() => emptyService.getDefaults(LIBRARY_CONFIG_MOCK_ACTOR), /No library configuration/i);
  assert.equal(livePort.saveCalls, 0);

  const conn = await emptyService.testNotificationConnection(LIBRARY_CONFIG_MOCK_ACTOR);
  assert.equal(conn.data.connected, false);

  const unseededService = new SuperadminSettingsLibraryConfigurationService(
    new SuperadminSettingsLibraryConfigurationReadRepository(),
  );
  await assert.rejects(() => unseededService.getDefaults(LIBRARY_CONFIG_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('settings-library-configuration rejects invalid image URLs and unauthorized actor', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null));
  await assert.rejects(
    () =>
      service.updateDefaults(LIBRARY_CONFIG_MOCK_ACTOR, {
        ...LIBRARY_CONFIG_MOCK_RECORD,
        logoUrl: 'javascript:alert(1)',
        updatedAt: undefined,
      }),
    (err: unknown) => err instanceof SuperadminSettingsLibraryConfigurationValidationException,
  );

  await assert.rejects(
    () => service.getDefaults({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('settings-library-configuration helpers handle sender count honestly, emit Rule 50 event, map PG errors, and mask RAG', async () => {
  const fakeDsNoSender = {
    isInitialized: true,
    async query() {
      return [{ notifications_enabled: true, notification_channel: 'EMAIL', notification_sender_id: '   ' }];
    },
  };
  const readiness = await new SuperadminSettingsLibraryConfigurationReadRepository(fakeDsNoSender as never).checkNotificationReadinessAsync();
  assert.equal(readiness.connected, true);
  assert.equal(readiness.activeProvidersCount, 0);

  assert.throws(
    () => mapLibraryConfigPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsLibraryConfigurationConflictException,
  );
  assert.throws(
    () => mapLibraryConfigPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsLibraryConfigurationValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendLibraryConfigAuditAndOutbox(
    { async query(sql, params) { captured.push({ sql, params }); return []; } },
    'LIBRARY_CONFIG_UPDATED',
    { actorId: LIBRARY_CONFIG_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN', requestId: LIBRARY_CONFIG_MOCK_ACTOR.requestId, ipAddress: '127.0.0.1' },
    LIBRARY_CONFIG_MOCK_RECORD,
  );
  assert.ok(captured.find((q) => q.sql.includes('public.audit_logs'))?.sql.includes('$5::text'));
  assert.equal(captured.find((q) => q.sql.includes('public.outbox_events'))?.params?.[2], SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS.UPDATED);

  const rag = mapLibraryConfigToRagMarkdown({
    ...LIBRARY_CONFIG_MOCK_RECORD,
    libraryName: 'Std\n|injected',
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.markdown.includes('li***@icici'));
  assert.ok(!rag.markdown.includes('iVBORw0KGgo='));
  assert.equal(rag.data.upiId, 'li***@icici');
  assert.equal(rag.data.logoUrl, '[omitted-data-url]');
  assert.equal(rag.data.upiQrUrl, '[omitted-data-url]');
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(Object.keys(LIBRARY_CONFIG_MOCK_SCENARIOS).length, 8);
});

test('settings-library-configuration blocks SVG data URLs, maps nested driverError.code, and preserves HTTPS URLs in RAG', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null));
  await assert.rejects(
    () =>
      service.updateDefaults(LIBRARY_CONFIG_MOCK_ACTOR, {
        ...LIBRARY_CONFIG_MOCK_RECORD,
        logoUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        updatedAt: undefined,
      }),
    (err: unknown) => err instanceof SuperadminSettingsLibraryConfigurationValidationException,
  );
  assert.throws(
    () => mapLibraryConfigPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsLibraryConfigurationConflictException,
  );
  const httpsRag = mapLibraryConfigToRagMarkdown({
    ...LIBRARY_CONFIG_MOCK_RECORD,
    logoUrl: 'https://cdn.example.com/logo.png',
    upiQrUrl: 'https://cdn.example.com/qr.png',
  });
  assert.equal(httpsRag.data.logoUrl, 'https://cdn.example.com/logo.png');
  assert.equal(httpsRag.data.upiQrUrl, 'https://cdn.example.com/qr.png');
});
