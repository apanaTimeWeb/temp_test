// RESPONSIBILITY: Define source-level test coverage for security password policy using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_security/security_password_policy/tests/SuperadminSecurityPasswordPolicyAsyncStateContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const moduleRoot = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_security/security_password_policy',
);
const componentsDir = resolve(moduleRoot, 'components');

describe('security_password_policy async-state contract', () => {
  it('uses an accessible reduced-motion-safe loading skeleton', () => {
    const source = readFileSync(resolve(componentsDir, 'SuperadminSecurityPasswordPolicyListSkeleton.tsx'), 'utf8');
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-busy="true"');
    expect(source).toContain('motion-reduce:animate-none');
    expect(source).toContain('key={key}');
  });
  it('provides safe localized error recovery and wires route boundaries', () => {
    const fallback = readFileSync(resolve(componentsDir, 'SuperadminSecurityPasswordPolicyErrorFallback.tsx'), 'utf8');
    const loading = readFileSync(resolve(moduleRoot, 'loading.tsx'), 'utf8');
    const error = readFileSync(resolve(moduleRoot, 'error.tsx'), 'utf8');
    expect(fallback).toContain('role="alert"');
    expect(fallback).toContain('COPY.MODULE_ROUTE_ERROR_MESSAGE');
    expect(fallback).not.toContain('error.stack');
    expect(loading).toContain('SuperadminSecurityPasswordPolicyListSkeleton');
    expect(error).toContain('SuperadminSecurityPasswordPolicyErrorFallback');
    expect(error).not.toContain('...props');
  });
});
