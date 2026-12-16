// RESPONSIBILITY: Live API contract verification for settings general.
// FLOW: Test runner -> superadmin_settings/settings_general/tests/SuperadminSettingsGeneralPreviewOnlyApiContract.test.ts -> assertions

import { SUPERADMIN_SETTINGS_GENERAL_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.api';
import { SUPERADMIN_SETTINGS_GENERAL_API } from '@/app/frontend_superadmin/superadmin_settings/settings_general/config/superadmin_settings_general.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_settings/settings_general API contract', () => {
  it('enables verified backend contract calls with 1:1 settings-general routes', () => {
    expect(SUPERADMIN_SETTINGS_GENERAL_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SETTINGS_GENERAL_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SETTINGS_GENERAL_API_CONTRACT_STATUS.source).toBe('BACKEND_SUPERADMIN_SETTINGS_GENERAL');
    expect(SUPERADMIN_SETTINGS_GENERAL_API.get).toBe('/api/v1/superadmin/settings/general');
    expect(SUPERADMIN_SETTINGS_GENERAL_API.update).toBe('/api/v1/superadmin/settings/general');
    expect(SUPERADMIN_SETTINGS_GENERAL_API.reset).toBe('/api/v1/superadmin/settings/general/reset');
  });
});
