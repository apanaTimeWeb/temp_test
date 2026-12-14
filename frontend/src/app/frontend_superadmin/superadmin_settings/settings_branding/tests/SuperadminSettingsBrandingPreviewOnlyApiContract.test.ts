// RESPONSIBILITY: Define source-level test coverage for settings branding using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_settings/settings_branding/tests/SuperadminSettingsBrandingPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.api';
import { SUPERADMIN_SETTINGS_BRANDING_API } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/config/superadmin_settings_branding.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_settings/settings_branding live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SETTINGS_BRANDING_API.GET).toBe('/api/v1/superadmin/settings/branding');
  });
});
