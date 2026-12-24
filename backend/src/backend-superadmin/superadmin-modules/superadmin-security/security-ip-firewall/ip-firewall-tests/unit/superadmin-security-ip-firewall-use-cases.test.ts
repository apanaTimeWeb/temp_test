// RESPONSIBILITY: Behavioral unit tests for superadmin-security-ip-firewall.

import assert from 'node:assert/strict';
import test from 'node:test';

import { HttpStatus } from '@nestjs/common';

import { mapIpFirewallRulesToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-mappers/superadmin-security-ip-firewall-rag.mapper.js';
import { mapIpFirewallPgError } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-helpers.js';
import { SuperadminSecurityIpFirewallReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.js';
import {
  SuperadminSecurityIpFirewallService,
  type IpFirewallRepositoryPort,
  type IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';
import {
  SuperadminSecurityIpFirewallConflictException,
  SuperadminSecurityIpFirewallNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import { SUPERADMIN_SECURITY_IP_FIREWALL_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-tests/fixtures/superadmin-security-ip-firewall-mock-scenarios.js';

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

test('security-ip-firewall rejects invalid CIDR, invalid id, page > 10000, and unauthorized actor', async () => {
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
  await assert.rejects(() => service.listRules(SUPERADMIN_ACTOR, { page: 10001 }), /Invalid IP firewall query/i);
  await assert.rejects(() => service.listRules(SUPERADMIN_ACTOR, { page: 1, bogus: 'x' }), /Invalid IP firewall query/i);
  await assert.rejects(() => service.removeRule(SUPERADMIN_ACTOR, '   '), /non-empty/i);
  await assert.rejects(
    () => service.listRules({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-ip-firewall fails closed when DataSource is uninitialized', async () => {
  const service = new SuperadminSecurityIpFirewallService();
  await assert.rejects(() => service.listRules(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('repository saveAsync refuses ON CONFLICT resurrection with 409; RAG, PG errors, and 8-state mock catalog work', async () => {
  const ds = {
    isInitialized: true,
    async transaction(work: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<unknown>) {
      return work({
        async query(sql: string) {
          assert.match(sql, /ON CONFLICT \(id\) DO NOTHING/);
          return [];
        },
      });
    },
  };
  const repo = new SuperadminSecurityIpFirewallReadRepository(ds as never);
  await assert.rejects(
    () =>
      repo.saveAsync(
        { id: 'dup-id', cidr: '10.0.0.0/8', action: 'BLOCK', reason: 'Duplicate test', createdAt: '2026-06-01T00:00:00.000Z' },
        { actorId: 'a', roleId: 'SUPERADMIN', requestId: '', ipAddress: '' },
      ),
    (err: unknown) => err instanceof SuperadminSecurityIpFirewallConflictException,
  );

  assert.equal(mapIpFirewallPgError({ code: '23505' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapIpFirewallPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapIpFirewallPgError({ code: '22P02' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.BAD_REQUEST);
  assert.equal(
    mapIpFirewallPgError(new SuperadminSecurityIpFirewallNotFoundException(), 'FALLBACK', 'msg').getStatus(),
    HttpStatus.NOT_FOUND,
  );

  const rag = mapIpFirewallRulesToRagMarkdown(
    [{ id: '1', cidr: '10.0.0.0/8', action: 'BLOCK', reason: 'Bad\n# spoof', createdAt: '2026-06-01T00:00:00.000Z' }],
    { total: 1, blocked: 1, allowed: 0 },
  );
  assert.doesNotMatch(rag, /\n# spoof/);
  assert.match(mapIpFirewallRulesToRagMarkdown([], { total: 0, blocked: 0, allowed: 0 }), /No IP firewall rules/);

  assert.deepEqual(Object.keys(SUPERADMIN_SECURITY_IP_FIREWALL_MOCK_SCENARIOS).sort(), [
    'ACTIVE',
    'EMPTY',
    'FORBIDDEN',
    'NOT_FOUND',
    'SERVER_500',
    'TIMEOUT',
    'UNAUTHORIZED',
    'VALIDATION_ERROR',
  ]);
});
