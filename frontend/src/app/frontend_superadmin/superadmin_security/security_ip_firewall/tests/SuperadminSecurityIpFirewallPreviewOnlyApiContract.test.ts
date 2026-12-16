// RESPONSIBILITY: Define source-level test coverage for security ip firewall using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_ip_firewall/tests/SuperadminSecurityIpFirewallPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_IP_FIREWALL_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import { SUPERADMIN_SECURITY_IP_FIREWALL_API } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/config/superadmin_security_ip_firewall.url_config';
import {
  IpFirewallCreateRuleRequestSchema,
  IpFirewallDeletePayloadSchema,
  IpFirewallListPayloadSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/schemas/SuperadminSecurityIpFirewallPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_ip_firewall live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_IP_FIREWALL_API.LIST).toBe('/api/v1/superadmin/security/ip-firewall');
    expect(SUPERADMIN_SECURITY_IP_FIREWALL_API.CREATE).toBe('/api/v1/superadmin/security/ip-firewall');
    expect(SUPERADMIN_SECURITY_IP_FIREWALL_API.DELETE('rule-1')).toBe('/api/v1/superadmin/security/ip-firewall/rule-1');
  });

  it('validates IP firewall list, create, and delete contracts at runtime', () => {
    const createParsed = IpFirewallCreateRuleRequestSchema.safeParse({
      cidr: '192.168.10.0/24',
      action: 'ALLOW',
      reason: 'Headquarters static gateway',
    });
    expect(createParsed.success).toBe(true);

    const listParsed = IpFirewallListPayloadSchema.safeParse({
      total: 1,
      items: [
        {
          id: 'rule-1',
          cidr: '192.168.10.0/24',
          action: 'ALLOW',
          reason: 'Headquarters static gateway',
          createdAt: '2026-12-16T00:00:00.000Z',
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
      counts: {
        total: 1,
        blocked: 0,
        allowed: 1,
      },
    });
    expect(listParsed.success).toBe(true);

    const deleteParsed = IpFirewallDeletePayloadSchema.safeParse({ deleted: true, id: 'rule-1' });
    expect(deleteParsed.success).toBe(true);
  });
});
