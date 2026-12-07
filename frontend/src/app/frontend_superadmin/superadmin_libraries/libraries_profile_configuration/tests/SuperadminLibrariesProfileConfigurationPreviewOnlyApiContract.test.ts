import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS } from '../api/superadmin_libraries_profile_configuration.api';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API } from '../config/superadmin_libraries_profile_configuration.url_config';

describe('superadmin_libraries/libraries_profile_configuration live API contract', () => {
  it('exposes verified backend profile endpoints', () => {
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getProfile).toBe('/api/v1/superadmin/libraries/profile');
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.updateProfile).toBe('/api/v1/superadmin/libraries/profile');
  });
});
