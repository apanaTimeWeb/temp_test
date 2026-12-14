// RESPONSIBILITY: Define source-level test coverage for security ip firewall using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_ip_firewall/tests/SuperadminSecurityIpFirewallPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_IP_FIREWALL_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import { SUPERADMIN_SECURITY_IP_FIREWALL_API } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/config/superadmin_security_ip_firewall.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_ip_firewall live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_IP_FIREWALL_API.LIST).toBe('/api/v1/superadmin/security/ip-firewall');
  });
});
