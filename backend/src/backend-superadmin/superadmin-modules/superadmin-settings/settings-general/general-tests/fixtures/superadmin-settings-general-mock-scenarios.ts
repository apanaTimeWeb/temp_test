// RESPONSIBILITY: 8-state offline mock scenario catalog for settings-general tests.
// FLOW: general-tests/unit/superadmin-settings-general-use-cases.test.ts -> mock-scenarios

import { DEFAULT_GENERAL_SETTINGS_STATE } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-constants.js';
import type {
  SettingsGeneralActorContext,
  SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

export type SettingsGeneralScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const GENERAL_MOCK_ACTOR: SettingsGeneralActorContext = {
  actorId: '00000000-0000-4000-8000-000000000035',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.general.view', 'superadmin.settings.general.update'],
  requestId: '00000000-0000-4000-8000-000000000036',
  ipAddress: '127.0.0.1',
};

export const GENERAL_MOCK_RECORD: SuperadminSettingsGeneralRecord = {
  ...DEFAULT_GENERAL_SETTINGS_STATE,
  maintenance: { ...DEFAULT_GENERAL_SETTINGS_STATE.maintenance, emergencyBypassKey: 'top-secret-bypass-key' },
  updatedAt: '2026-12-20T00:00:00.000Z',
};

export const GENERAL_MOCK_SCENARIOS: Readonly<
  Record<SettingsGeneralScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Configured general settings returned.', expectedStatus: 200 },
  empty: { description: 'No general settings configured yet (strict 404).', expectedStatus: 404 },
  loading: { description: 'Pending async fetch against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Invalid email/bounds/PIN rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing general settings permission.', expectedStatus: 403 },
  not_found: { description: 'GET general returns 404 without auto-write.', expectedStatus: 404 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB error fails closed.', expectedStatus: 500 },
};
