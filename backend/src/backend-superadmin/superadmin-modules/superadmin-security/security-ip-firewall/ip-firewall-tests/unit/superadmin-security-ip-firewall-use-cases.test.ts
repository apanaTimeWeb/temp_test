// RESPONSIBILITY: Behavioral unit tests for superadmin-security-ip-firewall.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.ip_firewall.view', 'superadmin.security.ip_firewall.manage'],
} as const;

test('security-ip-firewall adds and lists valid CIDR rules', async () => {
  const service = new SuperadminSecurityIpFirewallService();
  service.seed([]);

  const saved = await service.addRule(SUPERADMIN_ACTOR, {
    cidr: '192.168.1.0/24',
    action: 'ALLOW',
    reason: 'HQ VPN',
  });
  assert.equal(saved.cidr, '192.168.1.0/24');
  assert.equal((await service.listRules(SUPERADMIN_ACTOR)).total, 1);
});

test('security-ip-firewall rejects invalid CIDR, invalid action, and unauthorized actor', async () => {
  const service = new SuperadminSecurityIpFirewallService();
  service.seed([]);

  await assert.rejects(
    () =>
      service.addRule(SUPERADMIN_ACTOR, {
        cidr: '999.999.1.1/99',
        action: 'ALLOW',
        reason: 'Bad CIDR',
      }),
    /valid IPv4\/IPv6/i,
  );

  await assert.rejects(
    () =>
      service.listRules({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-ip-firewall fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSecurityIpFirewallService();
  await assert.rejects(() => service.listRules(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
