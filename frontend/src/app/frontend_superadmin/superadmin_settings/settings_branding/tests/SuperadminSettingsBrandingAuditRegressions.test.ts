import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.query_keys';
import {
  extractBrandingObject,
  normalizeBrandingHexColor,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingEnvelope';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_settings/settings_branding');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('settings_branding audit regressions', () => {
  it('enforces Rule 11 two-export url_config and removes cross-imports', () => {
    const exports = read('config/superadmin_settings_branding.url_config.ts').match(/^export\s+const\s+\w+/gm) ?? [];
    expect(exports).toHaveLength(2);
    expect(read('api/superadmin_settings_branding.api.ts')).not.toContain('extractSuperadminObject');
    expect(read('api/superadmin_settings_branding.api.ts')).not.toContain('message?: unknown');
    expect(read('api/superadmin_settings_branding.api.ts')).toContain('extractBrandingObject');
    expect(read('loading.tsx')).not.toContain('SuperadminPageLoader');
    expect(read('loading.tsx')).toContain('SuperadminSettingsBrandingListSkeleton');
  });

  it('scopes query keys, wraps sections in error boundary, and fixes contrast tokens', () => {
    const scope = { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' };
    expect(SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.scopedDetail(scope, 'global')).toEqual([
      'superadmin', 'superadmin_settings', 'settings_branding', 't-1', 'b-1', 'u-1', 'detail', 'global',
    ]);
    expect(extractBrandingObject({ success: true, data: { data: { primaryColor: '#4f46e5' } } })).toEqual({
      primaryColor: '#4f46e5',
    });
    expect(normalizeBrandingHexColor(' #0ea5e9 ')).toBe('#0ea5e9');
    expect(normalizeBrandingHexColor('red')).toBeNull();
    expect(read('components/SuperadminSettingsBrandingPageClient.tsx')).toContain('SuperadminSettingsBrandingSectionBoundary');
    expect(read('components/SuperadminSettingsBrandingPageClient.tsx')).toContain("tCopy('COPY.BRANDING_LOAD_ERROR')");
    expect(read('components/SuperadminSettingsBrandingPageClient.tsx')).not.toContain('{errorMessage}');
    expect(read('not-found.tsx')).toContain('min-h-11');
    for (const rel of [
      'not-found.tsx',
      'components/SuperadminSettingsBrandingErrorFallback.tsx',
      'hooks/useSuperadminSettingsBrandingConfirm.ts',
    ]) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/secondary`).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
      expect(src, `${rel} bare ring-primary`).not.toMatch(/\bring-primary\b/);
    }
    expect(read('hooks/useSuperadminSettingsBranding.ts')).not.toContain('brandingQuery.error');
    expect(read('hooks/useSuperadminSettingsBranding.ts')).toContain('scopedDetail');
  });
});
