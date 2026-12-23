import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/config/superadmin_libraries_profile_configuration.url_config';
import { LibraryProfileRecordSchema } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

describe('superadmin_libraries/libraries_profile_configuration live API contract', () => {
  it('exposes verified backend profile endpoints', () => {
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getProfile).toBe('/api/v1/superadmin/libraries/profile');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.updateProfile).toBe('/api/v1/superadmin/libraries/profile');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.changePassword).toBe('/api/v1/superadmin/libraries/profile/password');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.revokeSession('sess-1')).toBe('/api/v1/superadmin/libraries/profile/sessions/sess-1');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.uploadAvatar).toBe('/api/v1/superadmin/libraries/profile/avatar');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getAvatar).toBe('/api/v1/superadmin/libraries/profile/avatar');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.deleteAvatar).toBe('/api/v1/superadmin/libraries/profile/avatar');
  });

  it('validates live backend profile payloads including MFA and session telemetry', () => {
    const parsed = LibraryProfileRecordSchema.parse({
      id: '55555555-5555-4555-8555-555555555501',
      fullName: 'Superadmin Lead',
      email: 'lead@libraryos.example',
      phone: null,
      revision: 2,
      role: 'SUPERADMIN',
      status: 'ACTIVE',
      mfaEnabled: true,
      mfaMethod: 'TOTP',
      activeSessions: [
        {
          id: 'sess-1',
          device: 'Desktop Browser',
          browser: 'Chrome',
          location: 'IN',
          ipAddress: '127.0.0.1',
          lastSeenAt: '2026-12-16T00:00:00.000Z',
          status: 'ACTIVE',
        },
      ],
    });
    expect(parsed.phone).toBe('');
    expect(parsed.mfaEnabled).toBe(true);
    expect(parsed.activeSessions).toHaveLength(1);
  });
});
