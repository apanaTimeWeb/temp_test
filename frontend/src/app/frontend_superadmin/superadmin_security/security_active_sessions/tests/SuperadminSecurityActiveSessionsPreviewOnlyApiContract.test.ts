// RESPONSIBILITY: Define source-level test coverage for security active sessions using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_active_sessions/tests/SuperadminSecurityActiveSessionsPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_active_sessions live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.LIST).toBe('/api/v1/superadmin/security/active-sessions');
  });
});
