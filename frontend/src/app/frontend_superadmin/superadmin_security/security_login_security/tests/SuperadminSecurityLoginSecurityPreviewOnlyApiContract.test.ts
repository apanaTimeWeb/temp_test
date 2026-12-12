// RESPONSIBILITY: Define source-level test coverage for security login security using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_login_security/tests/SuperadminSecurityLoginSecurityPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.api';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API } from '@/app/frontend_superadmin/superadmin_security/security_login_security/config/superadmin_security_login_security.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_login_security live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.GET).toBe('/api/v1/superadmin/security/login-security');
  });
});
