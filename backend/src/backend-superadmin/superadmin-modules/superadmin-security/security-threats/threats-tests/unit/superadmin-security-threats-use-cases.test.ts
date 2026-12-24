// RESPONSIBILITY: Behavioral unit tests for superadmin-security-threats (409 conflict, safe PG error map, Rule 50 events, LIKE escaping, IP-masked RAG, 8-state mock catalog).
// FLOW: node --test -> SuperadminSecurityThreatsService / helpers / repo / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SECURITY_THREATS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-events.constants.js';
import {
  SuperadminSecurityThreatsConflictException,
  SuperadminSecurityThreatsInternalException,
  SuperadminSecurityThreatsNotFoundException,
  SuperadminSecurityThreatsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import { mapSecurityThreatsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-mappers/superadmin-security-threats-rag.mapper.js';
import {
  appendThreatsAuditAndOutbox,
  buildThreatsWhereClause,
  mapThreatsPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-helpers.js';
import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';
import {
  SuperadminSecurityThreatsService,
  type ThreatsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';
import {
  THREATS_MOCK_ACTOR,
  THREATS_MOCK_RECORD,
  THREATS_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-tests/fixtures/superadmin-security-threats-mock-scenarios.js';
import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

function createPortDouble(initial: SecurityThreatRecord[] = []): { port: ThreatsRepositoryPort; records: SecurityThreatRecord[] } {
  const records = [...initial];
  const port: ThreatsRepositoryPort = {
    async findPageAsync(query) {
      const filtered = records.filter((item) => {
        if (query.severity !== 'ALL' && item.severity !== query.severity) return false;
        if (query.status !== 'ALL' && item.status !== query.status) return false;
        if (query.search) {
          const needle = query.search.toLowerCase();
          return item.sourceIp.toLowerCase().includes(needle) || item.description.toLowerCase().includes(needle);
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
      const updated: SecurityThreatRecord = { ...records[idx], status, mitigatedAt: status === 'MITIGATED' ? '2026-12-20T00:00:00.000Z' : null, mitigatedBy: THREATS_MOCK_ACTOR.actorId };
      records[idx] = updated;
      return updated;
    },
  };
  return { port, records };
}

test('security-threats reports, lists with filters/pagination, and mitigates threats', async () => {
  const { port } = createPortDouble();
  const service = new SuperadminSecurityThreatsService(port);
  const reported = await service.report(THREATS_MOCK_ACTOR, {
    severity: 'HIGH',
    sourceIp: '203.0.113.42',
    description: 'Credential stuffing burst detected on login endpoint',
  });
  assert.equal(reported.status, 'OPEN');

  const listed = await service.list(THREATS_MOCK_ACTOR, { severity: 'HIGH', page: 1, limit: 10 });
  assert.equal(listed.total, 1);
  assert.equal(listed.counts.openCount, 1);

  const mitigated = await service.mitigate(THREATS_MOCK_ACTOR, reported.id);
  assert.equal(mitigated.status, 'MITIGATED');

  const afterMitigate = await service.list(THREATS_MOCK_ACTOR);
  assert.equal(afterMitigate.counts.mitigatedCount, 1);

  await assert.rejects(() => service.mitigate(THREATS_MOCK_ACTOR, 'missing-id'), SuperadminSecurityThreatsNotFoundException);
});

test('security-threats rejects invalid IP and unauthorized actor', async () => {
  const { port } = createPortDouble();
  const service = new SuperadminSecurityThreatsService(port);
  await assert.rejects(
    () => service.report(THREATS_MOCK_ACTOR, { severity: 'HIGH', sourceIp: 'not-an-ip', description: 'Invalid IP test' }),
    /valid IPv4 or IPv6/i,
  );
  await assert.rejects(
    () => service.list({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-threats repository fails closed without DataSource and rejects duplicate/soft-deleted ID with 409', async () => {
  const unseeded = new SuperadminSecurityThreatsService(new SuperadminSecurityThreatsReadRepository());
  await assert.rejects(() => unseeded.list(THREATS_MOCK_ACTOR), /DataSource is not initialized/i);

  const ds = {
    isInitialized: true,
    async transaction<T>(fn: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({ async query() { return []; } });
    },
  };
  const repo = new SuperadminSecurityThreatsReadRepository(ds as never);
  await assert.rejects(
    () => repo.saveAsync(THREATS_MOCK_RECORD, { actorId: THREATS_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN' }),
    (err: unknown) => err instanceof SuperadminSecurityThreatsConflictException,
  );
});

test('security-threats helpers sanitize SQL errors, escape LIKE, emit Rule 50 events, and mask IPs in RAG', async () => {
  assert.throws(
    () => mapThreatsPgError(new Error('secret SQL syntax details'), 'FALLBACK', 'Safe message.'),
    (err: unknown) => err instanceof SuperadminSecurityThreatsInternalException && !err.message.includes('secret SQL'),
  );
  assert.throws(
    () => mapThreatsPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityThreatsConflictException,
  );
  assert.throws(
    () => mapThreatsPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityThreatsValidationException,
  );

  const where = buildThreatsWhereClause({ page: 1, limit: 25, severity: 'ALL', status: 'ALL', search: '100%_test\\x' });
  assert.equal(where.params[0], '%100\\%\\_test\\\\x%');
  assert.ok(where.whereSql.includes("ESCAPE '\\'"));

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendThreatsAuditAndOutbox(
    { async query(sql, params) { captured.push({ sql, params }); return []; } },
    'MITIGATE_THREAT',
    THREATS_MOCK_RECORD.id,
    { actorId: THREATS_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN', requestId: THREATS_MOCK_ACTOR.requestId, ipAddress: '127.0.0.1' },
    { status: 'MITIGATED' },
  );
  assert.ok(captured.find((q) => q.sql.includes('public.audit_logs'))?.sql.includes('$5::text'));
  assert.equal(captured.find((q) => q.sql.includes('public.outbox_events'))?.params?.[2], SUPERADMIN_SECURITY_THREATS_EVENTS.MITIGATED);

  const rag = mapSecurityThreatsToRagMarkdown({
    items: [{ ...THREATS_MOCK_RECORD, description: 'Burst\n|injected' }],
    total: 1, page: 1, limit: 25, totalPages: 1, hasNext: false, hasPrev: false,
    counts: { total: 1, openCount: 1, mitigatedCount: 0, criticalCount: 1 },
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.markdown.includes('203.0.x.x'));
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(rag.data.items[0].sourceIp, '203.0.x.x');
  assert.ok(!JSON.stringify(rag.data).includes('203.0.113.'));
  assert.equal(Object.keys(THREATS_MOCK_SCENARIOS).length, 8);
});

test('security-threats rejects unknown query/body keys (.strict), unwraps tuple RETURNING, and handles nested driverError.code', async () => {
  const { port } = createPortDouble();
  const service = new SuperadminSecurityThreatsService(port);
  await assert.rejects(
    () => service.list(THREATS_MOCK_ACTOR, { page: 1, bogus: 'x' }),
    (err: unknown) => err instanceof SuperadminSecurityThreatsValidationException,
  );
  await assert.rejects(
    () => service.report(THREATS_MOCK_ACTOR, { severity: 'HIGH', sourceIp: '203.0.113.10', description: 'Valid desc', extra: 1 } as never),
    (err: unknown) => err instanceof SuperadminSecurityThreatsValidationException,
  );
  const tupleDs = {
    isInitialized: true,
    async transaction<T>(fn: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({ async query(sql: string) { return sql.includes('RETURNING id') ? [[{ id: THREATS_MOCK_RECORD.id }], 1] : []; } });
    },
  };
  const saved = await new SuperadminSecurityThreatsReadRepository(tupleDs as never).saveAsync(THREATS_MOCK_RECORD, { actorId: THREATS_MOCK_ACTOR.actorId, roleId: 'SUPERADMIN' });
  assert.equal(saved.id, THREATS_MOCK_RECORD.id);
  assert.throws(
    () => mapThreatsPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityThreatsConflictException,
  );
});
