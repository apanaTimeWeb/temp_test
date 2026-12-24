// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-branding (GET no auto-write, Rule 50 event, PG error map, RAG sanitization, 8-state mock catalog).
// FLOW: node --test -> SuperadminSettingsBrandingService / helpers / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SETTINGS_BRANDING_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-events.constants.js';
import {
  SuperadminSettingsBrandingConflictException,
  SuperadminSettingsBrandingValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import { mapBrandingToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-mappers/superadmin-settings-branding-rag.mapper.js';
import {
  appendBrandingAuditAndOutbox,
  mapBrandingPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-helpers.js';
import { SuperadminSettingsBrandingReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.js';
import {
  type BrandingRepositoryPort,
  SuperadminSettingsBrandingService,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';
import {
  BRANDING_MOCK_ACTOR,
  BRANDING_MOCK_RECORD,
  BRANDING_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-tests/fixtures/superadmin-settings-branding-mock-scenarios.js';
import type { SuperadminSettingsBrandingRecord } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

function createPortDouble(
  initial: SuperadminSettingsBrandingRecord | null = null,
  liveDb = false,
): BrandingRepositoryPort & { saveCalls: number } {
  let state = initial;
  const double: BrandingRepositoryPort & { saveCalls: number } = {
    saveCalls: 0,
    hasLiveDatabase: () => liveDb,
    async getBrandingAsync() {
      return state;
    },
    async saveBrandingAsync(next) {
      double.saveCalls += 1;
      state = next;
      return next;
    },
  };
  return double;
}

test('settings-branding validates hex colors, optional safe logoUrl, and persists state', async () => {
  const service = new SuperadminSettingsBrandingService(createPortDouble(null));

  const updated = await service.updateBranding(BRANDING_MOCK_ACTOR, {
    libraryName: 'Takshila Cloud',
    tagline: 'Modern Reading Spaces',
    primaryColor: '#1D4ED8',
    accentColor: '#F59E0B',
    logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
    logoFileName: 'takshila-logo.png',
  });
  assert.equal(updated.libraryName, 'Takshila Cloud');
  assert.equal(updated.logoFileName, 'takshila-logo.png');

  const fetched = await service.getBranding(BRANDING_MOCK_ACTOR);
  assert.equal(fetched.primaryColor, '#1D4ED8');
  assert.equal(fetched.logoUrl, 'data:image/png;base64,iVBORw0KGgo=');

  await assert.rejects(
    () =>
      service.updateBranding(BRANDING_MOCK_ACTOR, {
        libraryName: 'Takshila Cloud',
        tagline: 'Invalid hex',
        primaryColor: 'red',
        accentColor: '#F59E0B',
      }),
    (err: unknown) => err instanceof SuperadminSettingsBrandingValidationException,
  );
});

test('settings-branding GET never auto-writes even with live DB and fails closed without DataSource', async () => {
  const livePort = createPortDouble(null, true);
  const emptyService = new SuperadminSettingsBrandingService(livePort);
  await assert.rejects(() => emptyService.getBranding(BRANDING_MOCK_ACTOR), /No branding settings/i);
  assert.equal(livePort.saveCalls, 0);

  const liveRepo = new SuperadminSettingsBrandingReadRepository();
  const unseededService = new SuperadminSettingsBrandingService(liveRepo);
  await assert.rejects(() => unseededService.getBranding(BRANDING_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('settings-branding rejects unauthorized actor', async () => {
  const service = new SuperadminSettingsBrandingService(createPortDouble(null));
  await assert.rejects(
    () => service.getBranding({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('settings-branding helpers emit Rule 50 event, cast resource_id, map PG errors, and omit base64 logo in RAG', async () => {
  assert.throws(
    () => mapBrandingPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsBrandingConflictException,
  );
  assert.throws(
    () => mapBrandingPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsBrandingValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendBrandingAuditAndOutbox(
    { async query(sql, params) { captured.push({ sql, params }); return []; } },
    'BRANDING_UPDATED',
    { actorId: BRANDING_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN', requestId: BRANDING_MOCK_ACTOR.requestId, ipAddress: '127.0.0.1' },
    BRANDING_MOCK_RECORD,
  );
  assert.ok(captured.find((q) => q.sql.includes('public.audit_logs'))?.sql.includes('$5::text'));
  assert.equal(captured.find((q) => q.sql.includes('public.outbox_events'))?.params?.[2], SUPERADMIN_SETTINGS_BRANDING_EVENTS.UPDATED);

  const rag = mapBrandingToRagMarkdown({
    ...BRANDING_MOCK_RECORD,
    tagline: 'Modern\n|injected',
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.markdown.includes('| Has Logo | true |'));
  assert.ok(!rag.markdown.includes('iVBORw0KGgo='));
  assert.equal(rag.data.logoUrl, '[omitted-data-url]');
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(Object.keys(BRANDING_MOCK_SCENARIOS).length, 8);
});

test('settings-branding rejects SVG data URLs, maps nested driverError.code, and preserves HTTPS logoUrl in RAG', async () => {
  const service = new SuperadminSettingsBrandingService(createPortDouble(null));
  await assert.rejects(
    () =>
      service.updateBranding(BRANDING_MOCK_ACTOR, {
        libraryName: 'Takshila Cloud',
        tagline: 'Blocked SVG',
        primaryColor: '#1D4ED8',
        accentColor: '#F59E0B',
        logoUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        logoFileName: 'bad.svg',
      }),
    (err: unknown) => err instanceof SuperadminSettingsBrandingValidationException,
  );
  assert.throws(
    () => mapBrandingPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSettingsBrandingConflictException,
  );
  const httpsRag = mapBrandingToRagMarkdown({
    ...BRANDING_MOCK_RECORD,
    logoUrl: 'https://cdn.example.com/logo.png',
  });
  assert.equal(httpsRag.data.logoUrl, 'https://cdn.example.com/logo.png');
});
