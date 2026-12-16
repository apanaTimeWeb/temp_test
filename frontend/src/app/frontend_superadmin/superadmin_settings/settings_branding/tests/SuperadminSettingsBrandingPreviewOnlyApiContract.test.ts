// RESPONSIBILITY: Live API contract & schema verification for settings branding.
// FLOW: Test runner -> SuperadminSettingsBrandingPreviewOnlyApiContract.test.ts -> assertions.

import { SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.api';
import { SUPERADMIN_SETTINGS_BRANDING_API } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/config/superadmin_settings_branding.url_config';
import {
  SuperadminSettingsBrandingRecordSchema,
  SuperadminSettingsBrandingSchema,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/schemas/SuperadminSettingsBrandingSchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_settings/settings_branding live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SETTINGS_BRANDING_API.GET).toBe('/api/v1/superadmin/settings/branding');
    expect(SUPERADMIN_SETTINGS_BRANDING_API.UPDATE).toBe('/api/v1/superadmin/settings/branding');
  });

  it('validates branding payloads and responses including safe logoUrl with Zod', () => {
    const valid = SuperadminSettingsBrandingSchema.safeParse({
      libraryName: 'Takshila Library OS',
      tagline: 'Multi-Branch Study Centers',
      primaryColor: '#4F46E5',
      accentColor: '#0EA5E9',
      logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
      logoFileName: 'brand.png',
    });
    expect(valid.success).toBe(true);

    const badScript = SuperadminSettingsBrandingSchema.safeParse({
      libraryName: 'Takshila',
      tagline: 'Test',
      primaryColor: '#4F46E5',
      accentColor: '#0EA5E9',
      logoUrl: 'javascript:alert(1)',
    });
    expect(badScript.success).toBe(false);

    const responseParsed = SuperadminSettingsBrandingRecordSchema.safeParse({
      libraryName: 'Library OS',
      tagline: 'Your Knowledge Hub',
      primaryColor: '#4f46e5',
      accentColor: '#0ea5e9',
      logoUrl: null,
      updatedAt: '2026-12-16T00:00:00.000Z',
    });
    expect(responseParsed.success).toBe(true);
  });
});
