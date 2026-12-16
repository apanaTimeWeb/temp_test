// RESPONSIBILITY: Define source-level test coverage for security password policy using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_password_policy/tests/SuperadminSecurityPasswordPolicyPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.api';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_API } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/config/superadmin_security_password_policy.url_config';
import { PasswordPolicyResponseSchema } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_password_policy live API contract', () => {
  it('exposes verified 1:1 backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.GET).toBe('/api/v1/superadmin/security/password-policy');
    expect(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.UPDATE).toBe('/api/v1/superadmin/security/password-policy');
  });

  it('validates password policy complexity and hashing contracts at runtime', () => {
    const parsed = PasswordPolicyResponseSchema.safeParse({
      upper: true,
      symbol: true,
      length: 14,
      expiry: 90,
      requireNumbers: true,
      requireLowercase: true,
      preventHistoryCount: 5,
      hashingAlgorithm: 'Argon2id',
      updatedAt: '2026-12-16T00:00:00.000Z',
    });
    expect(parsed.success).toBe(true);
  });
});
