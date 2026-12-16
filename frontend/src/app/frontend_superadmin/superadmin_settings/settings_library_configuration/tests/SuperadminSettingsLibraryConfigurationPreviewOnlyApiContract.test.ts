// RESPONSIBILITY: Live API contract & Zod schema verification for settings library configuration.
// FLOW: Test runner -> SuperadminSettingsLibraryConfigurationPreviewOnlyApiContract.test.ts -> assertions.

import { SUPERADMINSYSTEMSETTINGS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/config/settings_library_configuration.url_config';
import {
  NotificationConnectionStatusSchema,
  SuperadminLibraryConfigurationRecordSchema,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_settings/settings_library_configuration live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(SUPERADMINSYSTEMSETTINGS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMINSYSTEMSETTINGS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.GET).toBe('/api/v1/superadmin/settings/library-configuration');
    expect(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.UPDATE).toBe('/api/v1/superadmin/settings/library-configuration');
    expect(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.TEST_CONNECTION).toBe(
      '/api/v1/superadmin/settings/library-configuration/test-connection',
    );
  });

  it('validates persisted configuration records and notification connection responses', () => {
    const recordParsed = SuperadminLibraryConfigurationRecordSchema.safeParse({
      appName: 'Library OS',
      primaryColor: '#4f46e5',
      secondaryColor: '#0ea5e9',
      logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
      gracePeriod: 3,
      penaltyPerDay: 20,
      enableLateFees: true,
      daysBefore: 7,
      enableAutoSuspend: true,
      enableAutoRestore: true,
      upiId: 'libraryos@upi',
      acceptCash: true,
      acceptUpi: true,
      acceptCard: true,
      acceptBank: false,
      notificationsEnabled: true,
      notificationChannel: 'EMAIL',
      notificationSenderId: 'LibraryOS',
      libraryName: 'Library OS',
      libraryTimezone: 'Asia/Kolkata',
      libraryCurrency: 'INR',
    });
    expect(recordParsed.success).toBe(true);

    const statusParsed = NotificationConnectionStatusSchema.safeParse({
      connected: true,
      activeProvidersCount: 1,
      channel: 'EMAIL',
      checkedAt: '2026-12-16T00:00:00.000Z',
    });
    expect(statusParsed.success).toBe(true);
  });
});
