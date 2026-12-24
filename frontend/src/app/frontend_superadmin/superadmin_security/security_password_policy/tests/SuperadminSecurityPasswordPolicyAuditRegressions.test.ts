// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_security/security_password_policy.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_security/security_password_policy/config/superadmin_security_password_policy.url_config';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_security/security_password_policy');

describe('security_password_policy audit regressions', () => {
  it('enforces Rule 11 strictly 2 exports, zero cross-imports, TanStack Query, and payload-scoped idempotency', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SECURITY_PASSWORD_POLICY_API',
      'SUPERADMIN_SECURITY_PASSWORD_POLICY_ROUTES',
    ]);
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_password_policy.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityPasswordPolicy.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(api).not.toContain('extractSuperadminObject');
    expect(hook).toContain('useQuery');
    expect(hook).toContain('saveIntentRef.current.sig !== sig');
    expect(hook.split('\n').length).toBeLessThanOrEqual(150);
    expect(SUPERADMIN_SECURITY_PASSWORD_POLICY_QUERY_KEYS.scopedPolicy('tenant-a')).toEqual([
      'superadmin',
      'superadmin_security',
      'security_password_policy',
      'tenant-a',
      'policy',
    ]);
  });

  it('uses section boundary, motion-safe classes, and semantic text tokens', () => {
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityPasswordPolicyPageClient.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminSecurityPasswordPolicyErrorFallback.tsx'), 'utf8');
    const confirmHook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityPasswordPolicyConfirm.ts'), 'utf8');

    expect(pageClient).toContain('SuperadminSecurityPasswordPolicySectionBoundary');
    expect(pageClient).not.toMatch(/(?<!motion-safe:)animate-spin/);
    expect(notFound).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(fallback).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(confirmHook).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
    expect(confirmHook).not.toMatch(/\btext-danger(?!-text)\b/);

    const api = readFileSync(resolve(ROOT, 'api/superadmin_security_password_policy.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSecurityPasswordPolicy.ts'), 'utf8');
    const routePage = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');

    expect(api).not.toContain('message?: unknown');
    expect(hook).not.toContain('policyQuery.error.message');
    expect(hook).toContain('COPY.PW_POLICY_SAVE_ERROR');
    expect(pageClient).not.toContain('{errorMessage}');
    expect(routePage).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    expect(notFound).toContain('min-h-11');
  });

  it('replaces dynamic sa-w-* and undefined border/shadow tokens, adds aria-pressed, role=region, id/name, and min-h-11', () => {
    const files = [
      'components/SuperadminSecurityPasswordPolicyPageClient.tsx',
      'components/SuperadminSecurityPasswordPolicyPolicyPanels.tsx',
      'components/SuperadminSecurityPasswordStrengthEvaluator.tsx',
      'components/SuperadminSecurityPasswordPolicyErrorFallback.tsx',
      'components/SuperadminSecurityPasswordPolicySectionBoundary.tsx',
    ];
    for (const rel of files) {
      const content = readFileSync(resolve(ROOT, rel), 'utf8');
      expect(content).not.toMatch(/\bborder-(?:danger|success|warning|info)-border\b/);
      expect(content).not.toContain('shadow-card');
      expect(content).toContain('min-h-11');
    }
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminSecurityPasswordPolicyPageClient.tsx'), 'utf8');
    const panels = readFileSync(resolve(ROOT, 'components/SuperadminSecurityPasswordPolicyPolicyPanels.tsx'), 'utf8');
    const evalComp = readFileSync(resolve(ROOT, 'components/SuperadminSecurityPasswordStrengthEvaluator.tsx'), 'utf8');

    expect(pageClient).not.toContain('tabIndex={0}');
    expect(pageClient).toContain('role="region"');
    expect(panels).toContain('aria-pressed=');
    expect(panels.split('\n').length).toBeLessThanOrEqual(300);
    expect(evalComp).not.toContain('sa-w-');
    expect(evalComp).toContain('role="progressbar"');
    expect(evalComp).toContain('id="security-password-strength-test-input"');
  });
});
