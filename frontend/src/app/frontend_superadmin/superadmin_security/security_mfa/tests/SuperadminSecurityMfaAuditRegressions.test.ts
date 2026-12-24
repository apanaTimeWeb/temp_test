// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_mfa.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_mfa/config/superadmin_security_mfa.url_config';
import { SUPERADMIN_SECURITY_MFA_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_mfa');

describe('security_mfa audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, TanStack Query, 300ms debounce, and file size limits', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_MFA_API',
      'SUPERADMIN_SECURITY_MFA_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_mfa.api.ts'), 'utf8');
    const table = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaAccountsTable.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaPolicyPanels.tsx'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityMfa.ts'), 'utf8');
    const mutHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityMfaMutations.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(api).not.toContain('extractSuperadminArray');
    expect(table).not.toContain('SuperadminTablePagination');
    expect(table).toContain('SuperadminSecurityMfaPagination');
    expect(table).toContain('<th scope="col"');
    expect(panels.split('\n').length).toBeLessThanOrEqual(300);
    expect(hook).toContain('useQuery');
    expect(hook).toContain('enrollmentSearch.trim()), 300)');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(mutHook).toContain('updateIntentRef.current.sig !== sig');
    expect(mutHook).toContain('regenKeyRef');
    expect(mutHook).toContain('testKeysRef');
    expect(mutHook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedPolicy('tenant-a')).toEqual([
      'superadmin',
      'superadmin_security',
      'security_mfa',
      'tenant-a',
      'policy',
    ]);
  });

  it('uses z-30 bg-overlay modal with Escape close, section boundary, motion-safe, and semantic tokens', () => {
    const modal = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaRecoveryModal.tsx'), 'utf8');
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaPageClient.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaErrorFallback.tsx'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityMfaConfirm.ts'), 'utf8');

    expect(modal).not.toContain('z-50');
    expect(modal).toContain('z-30');
    expect(modal).toContain('bg-overlay');
    expect(modal).toContain("event.key === 'Escape'");
    expect(modal).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(pageClient).toContain('SuperadminSecurityMfaSectionBoundary');
    expect(pageClient).not.toMatch(/(?<!motion-safe:)animate-spin/);
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(confirmHook).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmHook).not.toMatch(/\btext-danger(?!-text)\b/);

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_mfa.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityMfa.ts'), 'utf8');
    const mutHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityMfaMutations.ts'), 'utf8');
    const routePage = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');

    expect(api).not.toContain('message?: unknown');
    expect(hook).not.toContain('rawError.message');
    expect(mutHook).toContain('COPY.MFA_UPDATE_ERROR');
    expect(mutHook).toContain('COPY.MFA_REGEN_ERROR');
    expect(mutHook).toContain('COPY.MFA_TEST_AUTH_ERROR');
    expect(pageClient).not.toContain('{errorMessage}');
    expect(routePage).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('replaces undefined border/shadow tokens, adds id/name and min-h-11, delays revokeObjectURL, and handles clipboard errors', () => {
    const files = [
      'components/SuperadminSecurityMfaPageClient.tsx',
      'components/SuperadminSecurityMfaPolicyPanels.tsx',
      'components/SuperadminSecurityMfaAccountsTable.tsx',
      'components/SuperadminSecurityMfaRecoveryCard.tsx',
      'components/SuperadminSecurityMfaRecoveryModal.tsx',
      'components/SuperadminSecurityMfaPagination.tsx',
      'components/SuperadminSecurityMfaErrorFallback.tsx',
      'components/SuperadminSecurityMfaSectionBoundary.tsx',
    ];
    for (const rel of files) {
      const content = readFileSync(resolve(ROOT, rel), 'utf8');
      expect(content).not.toMatch(/\bborder-(?:danger|success|warning|info)-border\b/);
      expect(content).not.toContain('shadow-card');
      expect(content).toContain('min-h-11');
    }
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaPageClient.tsx'), 'utf8');
    const table = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaAccountsTable.tsx'), 'utf8');
    const pagination = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaPagination.tsx'), 'utf8');
    const modal = readFileSync(resolve(ROOT, 'components/SuperadminSecurityMfaRecoveryModal.tsx'), 'utf8');

    expect(pageClient).not.toContain('tabIndex={0}');
    expect(pageClient).toContain('role="region"');
    expect(table).toContain('id="security-mfa-enrollment-search"');
    expect(table).toContain('id="security-mfa-enrollment-role"');
    expect(pagination).toContain('id="security-mfa-page-size"');
    expect(modal).toContain('}, 1000);');
    expect(modal).toContain('navigator.clipboard?.writeText');
    expect(modal).toContain('.catch(');
    expect(modal).toContain('No recovery codes have been generated yet.');
  });
});
