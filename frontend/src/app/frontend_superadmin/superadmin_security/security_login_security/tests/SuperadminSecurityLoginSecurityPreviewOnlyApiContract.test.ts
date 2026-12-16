// RESPONSIBILITY: Define source-level test coverage for security login security using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_login_security/tests/SuperadminSecurityLoginSecurityPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.api';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API } from '@/app/frontend_superadmin/superadmin_security/security_login_security/config/superadmin_security_login_security.url_config';
import {
  LockedAccountsListResponseSchema,
  LoginSecurityPolicyResponseSchema,
  RecoveryLinkResponseSchema,
  UnlockAccountResponseSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_login_security live API contract', () => {
  it('exposes verified 1:1 backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.GET).toBe('/api/v1/superadmin/security/login-security');
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.UPDATE).toBe('/api/v1/superadmin/security/login-security');
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.LOCKED_ACCOUNTS).toBe(
      '/api/v1/superadmin/security/login-security/locked-accounts',
    );
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.UNLOCK_ACCOUNT('acc-1')).toBe(
      '/api/v1/superadmin/security/login-security/locked-accounts/acc-1/unlock',
    );
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.SEND_RECOVERY_LINK('acc-1')).toBe(
      '/api/v1/superadmin/security/login-security/locked-accounts/acc-1/recovery-link',
    );
  });

  it('validates login security policy and locked accounts contracts at runtime', () => {
    const policyParsed = LoginSecurityPolicyResponseSchema.safeParse({
      maxFailed: 5,
      lockDuration: 15,
      sessionTimeout: 60,
      forceLogout: true,
      progressiveDelay: true,
      ipAutoQuarantine: false,
      captchaTrigger: true,
      singleConcurrentSession: true,
      inviteExpiryHours: 48,
      resetTokenExpiryMins: 15,
      suspiciousTravelAlert: true,
      updatedAt: '2026-12-16T00:00:00.000Z',
    });
    expect(policyParsed.success).toBe(true);

    const lockedParsed = LockedAccountsListResponseSchema.safeParse({
      total: 1,
      items: [
        {
          id: 'lock-1',
          email: 'admin@library.test',
          role: 'TENANT_ADMIN',
          failedCount: 5,
          lockedAt: '2026-12-16T00:00:00.000Z',
          ip: '10.0.0.1',
          reason: 'Brute-force lock',
        },
      ],
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    expect(lockedParsed.success).toBe(true);

    expect(UnlockAccountResponseSchema.safeParse({ unlocked: true, id: 'lock-1' }).success).toBe(true);
    expect(
      RecoveryLinkResponseSchema.safeParse({
        sent: true,
        id: 'lock-1',
        recoverySentAt: '2026-12-16T00:00:00.000Z',
      }).success,
    ).toBe(true);
  });
});
