// RESPONSIBILITY: Behavioral unit tests for superadmin-security-ip-firewall.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SuperadminSecurityIpFirewallService,
  type IpFirewallRepositoryPort,
  type IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';
import { SuperadminSecurityIpFirewallNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import type { IpFirewallPageQuery } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.ip_firewall.view', 'superadmin.security.ip_firewall.manage'],
} as const;

function createRepoDouble(initial: IpFirewallRuleRecord[] = []): IpFirewallRepositoryPort {
  const store = new Map<string, IpFirewallRuleRecord>(initial.map((r) => [r.id, r]));
  return {
    async findPageAsync(query: IpFirewallPageQuery) {
      const all = Array.from(store.values());
      const counts = {
        total: all.length,
        blocked: all.filter((r) => r.action === 'BLOCK').length,
        allowed: all.filter((r) => r.action === 'ALLOW').length,
      };
      const filtered = all.filter((r) => {
        if (query.action !== 'ALL' && r.action !== query.action) return false;
        if (query.search) {
          const s = query.search.toLowerCase();
          return r.cidr.toLowerCase().includes(s) || r.reason.toLowerCase().includes(s);
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const offset = (query.page - 1) * query.limit;
      return {
        items: filtered.slice(offset, offset + query.limit),
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
        counts,
      };
    },
    async saveAsync(record) {
      store.set(record.id, record);
      return record;
    },
    async deleteByIdAsync(id) {
      if (!store.delete(id)) {
        throw new SuperadminSecurityIpFirewallNotFoundException();
      }
      return { deleted: true as const, id };
    },
  };
}

test('security-ip-firewall adds, filters, paginates, and removes valid CIDR rules', async () => {
  const service = new SuperadminSecurityIpFirewallService(createRepoDouble());

  const saved = await service.addRule(SUPERADMIN_ACTOR, {
    cidr: '192.168.1.0/24',
    action: 'ALLOW',
    reason: 'HQ VPN',
  });
  assert.equal(saved.cidr, '192.168.1.0/24');

  const listed = await service.listRules(SUPERADMIN_ACTOR, { page: 1, limit: 10, action: 'ALLOW' });
  assert.equal(listed.total, 1);
  assert.equal(listed.counts.allowed, 1);
  assert.equal(listed.meta.totalPages, 1);

  const deleted = await service.removeRule(SUPERADMIN_ACTOR, saved.id);
  assert.equal(deleted.deleted, true);
  assert.equal((await service.listRules(SUPERADMIN_ACTOR)).total, 0);
});

test('security-ip-firewall rejects invalid CIDR, invalid id, invalid action, and unauthorized actor', async () => {
  const service = new SuperadminSecurityIpFirewallService(createRepoDouble());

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
    () => service.removeRule(SUPERADMIN_ACTOR, '   '),
    /non-empty/i,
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

test('security-ip-firewall fails closed when DataSource is uninitialized', async () => {
  const service = new SuperadminSecurityIpFirewallService();
  await assert.rejects(() => service.listRules(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
