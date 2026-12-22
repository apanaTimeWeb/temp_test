// RESPONSIBILITY: 8-state offline mock scenario catalog for settings-branding tests.
// FLOW: branding-tests/unit/superadmin-settings-branding-use-cases.test.ts -> mock-scenarios

import type {
  BrandingActorContext,
  SuperadminSettingsBrandingRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

export type SettingsBrandingScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const BRANDING_MOCK_ACTOR: BrandingActorContext = {
  actorId: '00000000-0000-4000-8000-000000000034',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'],
  requestId: '00000000-0000-4000-8000-000000000035',
  ipAddress: '127.0.0.1',
};

export const BRANDING_MOCK_RECORD: SuperadminSettingsBrandingRecord = {
  libraryName: 'Takshila Cloud',
  tagline: 'Modern Reading Spaces',
  primaryColor: '#1D4ED8',
  accentColor: '#F59E0B',
  logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
  logoFileName: 'takshila-logo.png',
  updatedAt: '2026-12-20T00:00:00.000Z',
};

export const BRANDING_MOCK_SCENARIOS: Readonly<
  Record<SettingsBrandingScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Configured branding settings returned.', expectedStatus: 200 },
  empty: { description: 'No branding settings configured yet (strict 404).', expectedStatus: 404 },
  loading: { description: 'Pending async fetch against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Invalid hex color or unsafe logo URL rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing branding permission.', expectedStatus: 403 },
  not_found: { description: 'GET branding returns 404 without auto-write.', expectedStatus: 404 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB error fails closed.', expectedStatus: 500 },
};
