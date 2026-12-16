// RESPONSIBILITY: Define source-level test coverage for security mfa using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_mfa/tests/SuperadminSecurityMfaPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_MFA_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api';
import { SUPERADMIN_SECURITY_MFA_API } from '@/app/frontend_superadmin/superadmin_security/security_mfa/config/superadmin_security_mfa.url_config';
import {
  MfaEnrollmentsListResponseSchema,
  MfaPolicyResponseSchema,
  MfaRecoveryCodesResponseSchema,
  MfaTestAuthResponseSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/schemas/SuperadminSecurityMfaPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_mfa live API contract', () => {
  it('exposes verified 1:1 backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_MFA_API.GET).toBe('/api/v1/superadmin/security/mfa');
    expect(SUPERADMIN_SECURITY_MFA_API.UPDATE).toBe('/api/v1/superadmin/security/mfa');
    expect(SUPERADMIN_SECURITY_MFA_API.RECOVERY_CODES).toBe(
      '/api/v1/superadmin/security/mfa/recovery-codes',
    );
    expect(SUPERADMIN_SECURITY_MFA_API.REGENERATE_RECOVERY_CODES).toBe(
      '/api/v1/superadmin/security/mfa/recovery-codes/regenerate',
    );
    expect(SUPERADMIN_SECURITY_MFA_API.ENROLLMENTS).toBe(
      '/api/v1/superadmin/security/mfa/enrollments',
    );
    expect(SUPERADMIN_SECURITY_MFA_API.TEST_AUTH('enr-1')).toBe(
      '/api/v1/superadmin/security/mfa/enrollments/enr-1/test-auth',
    );
  });

  it('validates MFA policy, recovery codes, and enrollment contracts at runtime', () => {
    expect(
      MfaPolicyResponseSchema.safeParse({
        enabled: true,
        enforcedForSuperadmin: true,
        enforcedForLibraryAdmin: true,
        stepUpAuth: true,
        allowedMethods: ['TOTP', 'WEBAUTHN'],
        graceLogins: 2,
        updatedAt: '2026-12-16T00:00:00.000Z',
      }).success,
    ).toBe(true);

    expect(
      MfaRecoveryCodesResponseSchema.safeParse({
        codes: ['ABCD-1234-WXYZ'],
        generatedAt: '2026-12-16T00:00:00.000Z',
      }).success,
    ).toBe(true);

    expect(
      MfaEnrollmentsListResponseSchema.safeParse({
        total: 1,
        items: [
          {
            id: 'enr-1',
            name: 'Root Admin',
            email: 'root@libraryos.test',
            role: 'SuperAdmin',
            mfaEnabled: true,
            method: 'TOTP',
            enrolledAt: '2026-12-01',
            lastVerified: '2026-12-15',
            status: 'Enforced',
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
      }).success,
    ).toBe(true);

    expect(
      MfaTestAuthResponseSchema.safeParse({
        challenged: true,
        id: 'enr-1',
        lastVerified: '2026-12-16T00:00:00.000Z',
        email: 'root@libraryos.test',
      }).success,
    ).toBe(true);
  });
});
