// RESPONSIBILITY: Regression tests for libraries_onboarding_setup audit repairs (no double-wrapped ApiResponse, zero cross-imports, z-30 modal, retry-safe keys, scoped query keys).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.query_keys';
import { extractOnboardingObject } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/utils/SuperadminLibrariesOnboardingSetupEnvelope';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup');
const readMod = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('libraries_onboarding_setup audit regressions', () => {
  it('unwraps nested ApiResponse object envelopes safely', () => {
    expect(extractOnboardingObject({ success: true, data: { step: 2 } })).toEqual({ step: 2 });
    expect(extractOnboardingObject({ success: true, data: { data: { step: 3 } } })).toEqual({ step: 3 });
    expect(extractOnboardingObject(null)).toBeNull();
    expect(extractOnboardingObject([])).toBeNull();
  });

  it('removes double-wrapped ApiResponse, cross-imports, and enforces retry-safe keys', () => {
    const apiSrc = readMod('api/superadmin_libraries_onboarding_setup.api.ts');
    expect(apiSrc).not.toContain('apiFetch<ApiResponse<');
    expect(apiSrc).not.toContain('extractSuperadminObject');

    const hookSrc = readMod('hooks/useSuperadminLibrariesOnboardingSetupWizard.ts');
    expect(hookSrc).not.toContain('extractSuperadminObject');
    expect(hookSrc).not.toContain('res.message');
    expect(hookSrc).not.toContain('err.message');
    expect(hookSrc).toContain('tRef');
    expect(hookSrc).toContain('getStepKey');
    expect(hookSrc).toContain('clearStepKey');
    expect(hookSrc.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const urlCfg = readMod('config/superadmin_libraries_onboarding_setup.url_config.ts');
    expect(urlCfg).toContain('encodeURIComponent(libraryId)');

    const confirmSrc = readMod('hooks/useSuperadminLibrariesOnboardingSetupConfirm.ts');
    expect(confirmSrc).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmSrc).not.toMatch(/\btext-danger(?!-text)\b/);

    const notFoundSrc = readMod('not-found.tsx');
    expect(notFoundSrc).toContain('text-text-secondary');
    expect(notFoundSrc).toContain('min-h-11');

    const pageSrc = readMod('page.tsx');
    expect(pageSrc).toContain('text-text-secondary');

    expect(readMod('loading.tsx')).not.toContain('SuperadminLoader');
  });

  it('enforces z-30 + bg-overlay on SkipModal and session-scoped query keys', () => {
    const modal = readMod('components/SuperadminLibrariesOnboardingSetupSkipModal.tsx');
    expect(modal).toContain('z-30');
    expect(modal).not.toContain('z-50');
    expect(modal).toContain('bg-overlay');

    expect(
      SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_QUERY_KEYS.scopedDetail(
        { tenantId: 't1', branchId: 'b1', userId: 'u1' },
        'lib-1',
      ),
    ).toEqual(['superadmin', 'superadmin_libraries', 'libraries_onboarding_setup', 't1', 'b1', 'u1', 'detail', 'lib-1']);
  });
});
