import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.query_keys';
import { extractProfileObject } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationEnvelope';
import {
  buildProfileUpdatePayload,
  computeProfileInitials,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationMappers';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('libraries_profile_configuration audit regressions', () => {
  it('removes double-wrapped apiFetch generics and cross-imports', () => {
    const apiSrc = read('api/superadmin_libraries_profile_configuration.api.ts');
    const loadingSrc = read('loading.tsx');
    expect(apiSrc).not.toContain('apiFetch<ApiResponse<');
    expect(apiSrc).not.toContain('extractSuperadminObject');
    expect(apiSrc).toContain('extractProfileObject');
    expect(loadingSrc).not.toContain('SuperadminPageLoader');
    expect(loadingSrc).toContain('SuperadminLibrariesProfileConfigurationListSkeleton');
  });

  it('unwraps nested ApiResponse envelopes locally and keeps strict trimmed payloads', () => {
    expect(extractProfileObject({ success: true, data: { data: { id: '1', fullName: 'Admin' } } })).toEqual({
      id: '1',
      fullName: 'Admin',
    });
    expect(extractProfileObject(null)).toBeNull();
    expect(computeProfileInitials('Super Admin')).toBe('SA');
    expect(computeProfileInitials('Root')).toBe('RO');
    expect(
      buildProfileUpdatePayload({ fullName: '  Jane Doe ', email: ' jane@example.com ', phone: ' +91 98765 43210 ' }),
    ).toEqual({ fullName: 'Jane Doe', email: 'jane@example.com', phone: '+91 98765 43210' });
  });

  it('exposes session-scoped query keys alongside legacy keys', () => {
    const scope = { tenantId: 't-1', branchId: 'b-2', userId: 'u-3' };
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedAll(scope)).toEqual([
      'superadmin',
      'superadmin_libraries',
      'libraries_profile_configuration',
      't-1',
      'b-2',
      'u-3',
    ]);
    expect(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedDetail(scope, 'self')).toEqual([
      'superadmin',
      'superadmin_libraries',
      'libraries_profile_configuration',
      't-1',
      'b-2',
      'u-3',
      'detail',
      'self',
    ]);
  });

  it('enforces TanStack Query v5, section boundaries, payload-aware idempotency, semantic tokens, motion-safe, and localization', () => {
    const hookSrc = read('hooks/useSuperadminLibrariesProfileConfigurationForm.ts');
    const pageSrc = read('components/SuperadminLibrariesProfileConfigurationPageClient.tsx');
    const heroSrc = read('components/SuperadminLibrariesProfileHero.tsx');
    const securitySrc = read('components/SuperadminLibrariesProfileSecurityCard.tsx');
    const devicesSrc = read('components/SuperadminLibrariesProfileDevicesCard.tsx');
    const btnSrc = read('components/SuperadminLibrariesProfileConfigurationButton.tsx');
    const constantsSrc = read('constants/SuperadminLibrariesProfileConfigurationStaticConstants.ts');
    const notFoundSrc = read('not-found.tsx');
    const errorSrc = read('components/SuperadminLibrariesProfileConfigurationErrorFallback.tsx');

    expect(hookSrc).toContain('useQuery');
    expect(hookSrc).toContain('useMutation');
    expect(hookSrc).toContain('scopedDetail');
    expect(hookSrc).toContain('getCurrentUser');
    expect(hookSrc).toContain('saveIntentRef');
    expect(hookSrc).toContain('passwordIntentRef');
    expect(hookSrc).not.toContain('res.message');
    expect(hookSrc).not.toContain('error.message');
    expect(hookSrc.split(/\r?\n/).length).toBeLessThanOrEqual(150);
    expect(securitySrc).not.toContain('err.message');
    expect(read('hooks/useSuperadminLibrariesProfileConfigurationConfirm.ts')).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(notFoundSrc).toContain('min-h-11');
    expect(pageSrc).toContain('SuperadminLibrariesProfileSectionBoundary');
    expect(heroSrc).toContain('motion-safe:animate-spin');
    expect(heroSrc).toContain("tCopy('COPY.PROFILE_HERO_SUBTITLE')");
    expect(devicesSrc).toContain("tCopy('COPY.PROFILE_DEVICES_TITLE')");
    expect(btnSrc).toContain('motion-safe:active:scale-[0.98]');
    expect(constantsSrc).not.toMatch(/indigo-|rose-|slate-|text-white/);
    expect(notFoundSrc).not.toMatch(/(?<!text-)text-secondary/);
    expect(errorSrc).not.toMatch(/(?<!text-)text-secondary/);
    expect(securitySrc).toContain('noValidate');
    expect(securitySrc).toContain('type="submit"');
    expect(securitySrc).toContain("tCopy('COPY.PROFILE_PWD_HIDE_CURRENT')");
    expect(securitySrc).toContain('currentPassword === newPassword');
    expect(securitySrc).toContain('maxLength={128}');
    expect(securitySrc).toContain("role={passwordStatus.isError ? 'alert' : 'status'}");
    expect(securitySrc).toContain("PROFILE_PWD_ERR_NUM_REQ");
    expect(securitySrc).toContain("PROFILE_PWD_ERR_SYM_REQ");
    expect(pageSrc).not.toContain('validate-profile-preview-btn');
    expect(pageSrc.split(/\r?\n/).length).toBeLessThanOrEqual(300);
    expect(heroSrc).toContain('text-warning-text');
    expect(devicesSrc).toContain('bg-warning-bg');
    expect(devicesSrc).toContain('onRevokeSession');
    expect(read('locales/superadmin_libraries_profile_configuration_en.json')).not.toContain('user_mfa_enrollments');
    expect(read('locales/superadmin_libraries_profile_configuration_hi.json')).not.toContain('user_mfa_enrollments');
  });

  it('uses defined border-danger token, form field names, focus refs, and 44px mobile touch targets', () => {
    const inputSrc = read('components/SuperadminLibrariesProfileConfigurationInput.tsx');
    const boundarySrc = read('components/SuperadminLibrariesProfileSectionBoundary.tsx');
    const avatarSrc = read('components/SuperadminLibrariesProfileAvatarCard.tsx');
    const securitySrc = read('components/SuperadminLibrariesProfileSecurityCard.tsx');
    const devicesSrc = read('components/SuperadminLibrariesProfileDevicesCard.tsx');
    const heroSrc = read('components/SuperadminLibrariesProfileHero.tsx');
    const pageSrc = read('components/SuperadminLibrariesProfileConfigurationPageClient.tsx');
    const errorSrc = read('components/SuperadminLibrariesProfileConfigurationErrorFallback.tsx');

    expect(inputSrc).not.toContain('border-danger-border');
    expect(inputSrc).toContain('border-danger');
    expect(boundarySrc).not.toContain('border-danger-border');
    expect(boundarySrc).toContain('border-danger');
    expect(avatarSrc).toContain('id="profile-avatar-file-input"');
    expect(avatarSrc).toContain('name="avatar"');
    expect(securitySrc).toContain('name="currentPassword"');
    expect(securitySrc).toContain('name="newPassword"');
    expect(securitySrc).toContain('name="confirmPassword"');
    expect(securitySrc).toContain('currentPasswordRef.current?.focus()');
    expect(securitySrc).toContain('min-h-11 min-w-11');
    expect(securitySrc).toContain('border-danger bg-danger-bg');
    expect(devicesSrc).toContain('min-h-11 sm:min-h-9');
    expect(heroSrc).toContain('min-h-11 sm:min-h-9');
    expect(pageSrc).toContain('border-danger bg-danger-bg');
    expect(pageSrc).toContain('w-full sm:w-auto min-h-11');
    expect(errorSrc).toContain('min-h-11');
  });
});
