import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/config/superadmin_libraries_onboarding_setup.url_config';

describe('superadmin_libraries/libraries_onboarding_setup live API contract', () => {
  it('exposes verified backend onboarding endpoints', () => {
    expect(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API.getState('lib-1')).toBe('/api/v1/superadmin/libraries/onboarding/lib-1');
    expect(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API.saveStep).toBe('/api/v1/superadmin/libraries/onboarding/save');
  });
});
