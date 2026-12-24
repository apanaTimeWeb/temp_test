// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_login_security.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_login_security/config/superadmin_security_login_security.url_config';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_login_security');

describe('security_login_security audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, TanStack Query, and file size limits', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_LOGIN_SECURITY_API',
      'SUPERADMIN_SECURITY_LOGIN_SECURITY_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_login_security.api.ts'), 'utf8');
    const lockedTable = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityLockedAccountsTable.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityPolicyPanels.tsx'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityLoginSecurity.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(api).not.toContain('extractSuperadminArray');
    expect(lockedTable).not.toContain('SuperadminTablePagination');
    expect(lockedTable).toContain('SuperadminSecurityLoginSecurityPagination');
    expect(lockedTable).toContain('<th scope="col"');
    expect(panels.split('\n').length).toBeLessThanOrEqual(300);
    expect(hook).toContain('useQuery');
    expect(hook).toContain('saveIntentRef.current.sig !== sig');
    expect(hook).toContain('actionKeysRef');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS.scopedPolicy('tenant-a')).toEqual([
      'superadmin',
      'superadmin_security',
      'security_login_security',
      'tenant-a',
      'policy',
    ]);
  });

  it('uses section boundary, motion-safe classes, and semantic text tokens', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityPageClient.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityErrorFallback.tsx'), 'utf8');
    const lockedTable = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityLockedAccountsTable.tsx'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityLoginSecurityConfirm.ts'), 'utf8');

    expect(pageClient).toContain('SuperadminSecurityLoginSecuritySectionBoundary');
    expect(pageClient).not.toMatch(/(?<!motion-safe:)animate-spin/);
    expect(lockedTable).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(confirmHook).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmHook).not.toMatch(/\btext-danger(?!-text)\b/);

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_login_security.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityLoginSecurity.ts'), 'utf8');
    const routePage = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');

    expect(api).not.toContain('message?: unknown');
    expect(hook).not.toContain('rawError.message');
    expect(hook).toContain('COPY.LOGIN_SEC_SAVE_ERROR');
    expect(hook).toContain('COPY.LOGIN_SEC_UNLOCK_ERROR');
    expect(hook).toContain('COPY.LOGIN_SEC_RECOVERY_ERROR');
    expect(pageClient).not.toContain('{errorMessage}');
    expect(routePage).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('replaces undefined border-*-border tokens and enforces aria-pressed, pageSize id/name, and >=44px touch targets', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityPageClient.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityPolicyPanels.tsx'), 'utf8');
    const invite = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityInviteTravelSection.tsx'), 'utf8');
    const lockedTable = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityLockedAccountsTable.tsx'), 'utf8');
    const pagination = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityPagination.tsx'), 'utf8');
    const boundary = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecuritySectionBoundary.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityLoginSecurityErrorFallback.tsx'), 'utf8');

    for (const src of [pageClient, panels, lockedTable, boundary]) {
      expect(src).not.toMatch(/border-(?:danger|success|warning)-border/);
    }
    expect(invite).toContain('aria-pressed={inviteExpiryHours === hours}');
    expect(pagination).toContain('id="security-login-security-page-size"');
    for (const src of [pageClient, panels, invite, lockedTable, pagination, boundary, fallback]) {
      expect(src).toContain('min-h-11');
    }
  });
});
