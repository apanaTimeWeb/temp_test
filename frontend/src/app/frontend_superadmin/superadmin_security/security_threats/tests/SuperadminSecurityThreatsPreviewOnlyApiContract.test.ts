// RESPONSIBILITY: Define source-level test coverage for security threats using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_threats/tests/SuperadminSecurityThreatsPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api';
import { SUPERADMIN_SECURITY_THREATS_API } from '@/app/frontend_superadmin/superadmin_security/security_threats/config/superadmin_security_threats.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_threats live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_THREATS_API.LIST).toBe('/api/v1/superadmin/security/threats');
  });
});
