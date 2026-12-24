import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SETTINGS_GENERAL_ROUTES } from '@/app/frontend_superadmin/superadmin_settings/settings_general/config/superadmin_settings_general.url_config';
import { SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.query_keys';
import { extractSettingsGeneralObject } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralEnvelope';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_settings/settings_general');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('settings_general audit regressions', () => {
  it('enforces Rule 11 two-export url_config', () => {
    const urlConfigSrc = read('config/superadmin_settings_general.url_config.ts');
    const exports = urlConfigSrc.match(/^export\s+const\s+\w+/gm) ?? [];
    expect(exports).toHaveLength(2);
    expect(SUPERADMIN_SETTINGS_GENERAL_ROUTES.SUPERADMIN_NAVIGATION_ROUTES.settings_branding).toBe(
      '/superadmin/superadmin_settings/settings_branding',
    );
  });

  it('removes cross-imports, z-50 modal hazards, and secondary contrast bugs', () => {
    expect(read('hooks/useSuperadminSettingsGeneralData.ts')).not.toContain('extractSuperadminObject');
    expect(read('loading.tsx')).not.toContain('SuperadminPageLoader');
    expect(read('components/SuperadminSettingsGeneralExportModal.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminSettingsGeneralExportModal.tsx')).toContain('bg-overlay');
    expect(read('components/SuperadminSettingsGeneralResetConfirmModal.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminSettingsGeneralResetConfirmModal.tsx')).toContain('bg-overlay');
    expect(read('not-found.tsx')).not.toMatch(/(?<!text-)text-secondary/);
    expect(read('components/SuperadminSettingsGeneralPageClient.tsx')).toContain('SuperadminSettingsGeneralSectionBoundary');
    expect(read('components/SuperadminSettingsGeneralPageClient.tsx')).toContain("tCopy('COPY.GENERAL_LOAD_ERROR')");
    expect(read('components/SuperadminSettingsGeneralPageClient.tsx')).not.toContain('loadError.message');
    expect(read('hooks/useSuperadminSettingsGeneralData.ts')).not.toContain('response.message');
    expect(read('hooks/useSuperadminSettingsGeneralMutation.ts')).not.toContain('res.message');
    expect(read('hooks/useSuperadminSettingsGeneralMutation.ts')).not.toContain('response.message');
    expect(read('components/SuperadminSettingsGeneralExportModal.tsx')).toContain("'[REDACTED]'");
    expect(read('components/SuperadminSettingsGeneralMaintenanceModeCard.tsx')).toContain('maxLength={500}');
    expect(read('not-found.tsx')).toContain('min-h-11');
    for (const rel of [
      'not-found.tsx',
      'components/SuperadminSettingsGeneralErrorFallback.tsx',
      'components/SuperadminSettingsGeneralKpiCards.tsx',
      'components/SuperadminSettingsGeneralMaintenanceModeCard.tsx',
      'components/SuperadminSettingsGeneralPageClient.tsx',
      'components/SuperadminSettingsGeneralResetConfirmModal.tsx',
      'components/SuperadminSettingsGeneralSectionBoundary.tsx',
      'hooks/useSuperadminSettingsGeneralConfirm.ts',
    ]) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/secondary`).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
      expect(src, `${rel} bare ring-primary`).not.toMatch(/\bring-primary\b/);
      expect(src, `${rel} undefined border-danger-border`).not.toContain('border-danger-border');
      expect(src, `${rel} undefined border-warning-border`).not.toContain('border-warning-border');
      expect(src, `${rel} undefined border-success-border`).not.toContain('border-success-border');
      expect(src, `${rel} undefined shadow-card`).not.toContain('shadow-card');
    }
  });

  it('scopes query keys and unwraps envelopes locally', () => {
    const scope = { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' };
    expect(SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedDetail(scope, 'global')).toEqual([
      'superadmin', 'superadmin_settings', 'settings_general', 't-1', 'b-1', 'u-1', 'detail', 'global',
    ]);
    expect(extractSettingsGeneralObject({ success: true, data: { data: { currency: 'INR' } } })).toEqual({ currency: 'INR' });
    expect(extractSettingsGeneralObject(null)).toBeNull();
  });

  it('delays blob URL revoke and enforces min-h-11 modal/header touch targets', () => {
    expect(read('components/SuperadminSettingsGeneralExportModal.tsx')).toContain('setTimeout(() => URL.revokeObjectURL(url), 1000)');
    expect(read('components/SuperadminSettingsGeneralResetConfirmModal.tsx')).toContain('name="resetConfirmPhrase"');
    expect(read('components/SuperadminSettingsGeneralPageClient.tsx')).toContain('min-h-11');
  });
});
