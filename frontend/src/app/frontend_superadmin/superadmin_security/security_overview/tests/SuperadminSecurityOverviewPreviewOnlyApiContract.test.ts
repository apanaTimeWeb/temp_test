// RESPONSIBILITY: Define source-level test coverage for security overview using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_overview/tests/SuperadminSecurityOverviewPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMINSECURITYOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';
import { SUPERADMIN_SECURITY_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_security/security_overview/config/superadmin_security_overview.url_config';
import { SecurityOverviewPostureSchema } from '@/app/frontend_superadmin/superadmin_security/security_overview/schemas/SuperadminSecurityOverviewPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_overview live API contract', () => {
  it('exposes verified 1:1 backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_OVERVIEW_API.GET).toBe('/api/v1/superadmin/security/overview');
    expect(SUPERADMIN_SECURITY_OVERVIEW_API.LIBRARIES).toBe(
      '/api/v1/superadmin/security/overview/libraries',
    );
    expect(SUPERADMIN_SECURITY_OVERVIEW_API.ISOLATION_PROBE).toBe(
      '/api/v1/superadmin/security/overview/isolation-probe',
    );
    expect(SUPERADMIN_SECURITY_OVERVIEW_API.ADMINS).toBe(
      '/api/v1/superadmin/security/overview/admins',
    );
    expect(SUPERADMIN_SECURITY_OVERVIEW_API.IMPERSONATION).toBe(
      '/api/v1/superadmin/security/overview/impersonation',
    );
  });

  it('validates overview posture payloads at runtime', () => {
    const parsed = SecurityOverviewPostureSchema.safeParse({
      securityScore: 95,
      activeSessionsCount: 4,
      blockedIpsCount: 2,
      activeThreatsCount: 0,
      failedLoginsCount: 1,
      threatEvents: [],
      mfaEnforcedRoles: ['SUPERADMIN'],
      generatedAt: '2026-12-16T00:00:00.000Z',
    });
    expect(parsed.success).toBe(true);
  });
});
