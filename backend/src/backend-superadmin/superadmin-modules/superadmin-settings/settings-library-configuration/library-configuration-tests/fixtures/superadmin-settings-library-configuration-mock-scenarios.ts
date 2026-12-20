// RESPONSIBILITY: 8-state offline mock scenario catalog for settings-library-configuration tests.
// FLOW: library-configuration-tests/unit/superadmin-settings-library-configuration-use-cases.test.ts -> mock-scenarios

import type {
  LibraryConfigurationActorContext,
  SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

export type LibraryConfigurationScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const LIBRARY_CONFIG_MOCK_ACTOR: LibraryConfigurationActorContext = {
  actorId: '00000000-0000-4000-8000-000000000036',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.settings.library_config.view',
    'superadmin.settings.library_config.update',
  ],
  requestId: '00000000-0000-4000-8000-000000000037',
  ipAddress: '127.0.0.1',
};

export const LIBRARY_CONFIG_MOCK_RECORD: SuperadminLibraryConfigurationDefaultsRecord = {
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
  updatedAt: '2026-12-20T00:00:00.000Z',
};

export const LIBRARY_CONFIG_MOCK_SCENARIOS: Readonly<
  Record<LibraryConfigurationScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Configured library defaults returned.', expectedStatus: 200 },
  empty: { description: 'No defaults configured yet (strict 404).', expectedStatus: 404 },
  loading: { description: 'Pending async fetch against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Unsafe image URL or invalid bounds rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing library configuration permission.', expectedStatus: 403 },
  not_found: { description: 'GET defaults returns 404 without auto-write.', expectedStatus: 404 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB error fails closed.', expectedStatus: 500 },
};
