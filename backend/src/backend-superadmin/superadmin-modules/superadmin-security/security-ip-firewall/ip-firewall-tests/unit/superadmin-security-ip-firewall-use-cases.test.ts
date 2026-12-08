import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

test('security-ip-firewall adds and lists CIDR rules', () => {
  const service = new SuperadminSecurityIpFirewallService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.ip_firewall.view', 'superadmin.security.ip_firewall.manage'],
  };

  service.addRule(actor, { cidr: '192.168.1.0/24', action: 'ALLOW', reason: 'HQ VPN' });
  assert.equal(service.listRules(actor).total, 1);
});
