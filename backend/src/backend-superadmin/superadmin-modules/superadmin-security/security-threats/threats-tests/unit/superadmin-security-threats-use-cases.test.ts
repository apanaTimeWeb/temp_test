// RESPONSIBILITY: Behavioral unit tests for superadmin-security-threats with explicit repository port doubles and fail-closed DB checks.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityThreatsNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';
import {
  SuperadminSecurityThreatsService,
  type ThreatsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';
import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.threats.view', 'superadmin.security.threats.create'],
} as const;

function createPortDouble(initial: SecurityThreatRecord[] = []): {
  port: ThreatsRepositoryPort;
  records: SecurityThreatRecord[];
} {
  const records = [...initial];
  const port: ThreatsRepositoryPort = {
    async findPageAsync(query) {
      const filtered = records.filter((item) => {
        if (query.severity !== 'ALL' && item.severity !== query.severity) return false;
        if (query.status !== 'ALL' && item.status !== query.status) return false;
        if (query.search) {
          const needle = query.search.toLowerCase();
          return (
            item.sourceIp.toLowerCase().includes(needle) ||
            item.description.toLowerCase().includes(needle)
          );
        }
        return true;
      });
      const offset = (query.page - 1) * query.limit;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      return {
        items: filtered.slice(offset, offset + query.limit),
        total,
        page: query.page,
        limit: query.limit,
        totalPages,
        hasNext: query.page < totalPages,
        hasPrev: query.page > 1,
        counts: {
          total: records.length,
          openCount: records.filter((r) => r.status === 'OPEN').length,
          mitigatedCount: records.filter((r) => r.status === 'MITIGATED').length,
          criticalCount: records.filter((r) => r.severity === 'HIGH' || r.severity === 'CRITICAL').length,
        },
      };
    },
    async findByIdAsync(id) {
      return records.find((r) => r.id === id) ?? null;
    },
    async saveAsync(threat) {
      records.unshift(threat);
      return threat;
    },
    async updateStatusAsync(id, status) {
      const idx = records.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const updated: SecurityThreatRecord = {
        ...records[idx],
        status,
        mitigatedAt: status === 'MITIGATED' ? '2026-12-16T00:00:00.000Z' : null,
        mitigatedBy: SUPERADMIN_ACTOR.actorId,
      };
      records[idx] = updated;
      return updated;
    },
  };
  return { port, records };
}

test('security-threats reports, lists with filters/pagination, and mitigates threats', async () => {
  const { port } = createPortDouble();
  const service = new SuperadminSecurityThreatsService(port);

  const reported = await service.report(SUPERADMIN_ACTOR, {
    severity: 'HIGH',
    sourceIp: '203.0.113.42',
    description: 'Credential stuffing burst detected on login endpoint',
  });
  assert.equal(reported.status, 'OPEN');

  const listed = await service.list(SUPERADMIN_ACTOR, { severity: 'HIGH', page: 1, limit: 10 });
  assert.equal(listed.total, 1);
  assert.equal(listed.counts.openCount, 1);

  const mitigated = await service.mitigate(SUPERADMIN_ACTOR, reported.id);
  assert.equal(mitigated.status, 'MITIGATED');

  const afterMitigate = await service.list(SUPERADMIN_ACTOR);
  assert.equal(afterMitigate.counts.mitigatedCount, 1);

  await assert.rejects(
    () => service.mitigate(SUPERADMIN_ACTOR, 'missing-id'),
    SuperadminSecurityThreatsNotFoundException,
  );
});

test('security-threats rejects invalid IP and unauthorized actor', async () => {
  const { port } = createPortDouble();
  const service = new SuperadminSecurityThreatsService(port);

  await assert.rejects(
    () =>
      service.report(SUPERADMIN_ACTOR, {
        severity: 'HIGH',
        sourceIp: 'not-an-ip',
        description: 'Invalid source IP test',
      }),
    /valid IPv4 or IPv6/i,
  );

  await assert.rejects(
    () =>
      service.list({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-threats repository fails closed when PostgreSQL DataSource is uninitialized', async () => {
  const repository = new SuperadminSecurityThreatsReadRepository();
  const service = new SuperadminSecurityThreatsService(repository);
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
