// RESPONSIBILITY: Behavioral unit tests for superadmin-security-active-sessions (zero in-memory production state).

import assert from 'node:assert/strict';
import test from 'node:test';

import { HttpStatus } from '@nestjs/common';

import { mapActiveSessionsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-mappers/superadmin-security-active-sessions-rag.mapper.js';
import { mapActiveSessionPgError } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-helpers.js';
import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';
import {
  SuperadminSecurityActiveSessionsService,
  type ActiveSessionsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-tests/fixtures/superadmin-security-active-sessions-mock-scenarios.js';

import type { ActiveSessionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.sessions.view', 'superadmin.security.sessions.revoke'],
} as const;

function createPortDouble(initial: ActiveSessionRecord[]): ActiveSessionsRepositoryPort {
  const rows = [...initial];
  return {
    async findPageAsync(query) {
      const active = rows.filter((r) => r.status !== 'REVOKED');
      return {
        items: active,
        meta: {
          total: active.length,
          page: query.page,
          limit: query.limit,
          totalPages: Math.max(1, Math.ceil(active.length / query.limit)),
          hasNextPage: false,
          hasPrevPage: query.page > 1,
        },
        scopeCounts: {
          all: active.length,
          superadmin: active.filter((r) => r.actorId.includes('super')).length,
          libraryAdmin: active.filter((r) => !r.actorId.includes('super')).length,
        },
      };
    },
    async revokeSessionAsync(sessionId) {
      const idx = rows.findIndex((r) => r.sessionId === sessionId);
      if (idx === -1) return null;
      rows[idx] = { ...rows[idx], status: 'REVOKED' };
      return rows[idx];
    },
    async revokeAllAsync() {
      let count = 0;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].status !== 'REVOKED') {
          rows[i] = { ...rows[i], status: 'REVOKED' };
          count++;
        }
      }
      return { revokedCount: count };
    },
  };
}

test('security-active-sessions lists, paginates, revokes individual, and revokes all sessions', async () => {
  const service = new SuperadminSecurityActiveSessionsService(
    createPortDouble([
      {
        sessionId: 'sess-1',
        actorId: 'superadmin-1',
        ipAddress: '127.0.0.1',
        userAgent: 'Chrome',
        status: 'ACTIVE',
        createdAt: '2026-06-01T00:00:00.000Z',
      },
      {
        sessionId: 'sess-2',
        actorId: 'lib-admin-1',
        ipAddress: '127.0.0.2',
        userAgent: 'Edge',
        status: 'ACTIVE',
        createdAt: '2026-06-01T00:01:00.000Z',
      },
    ]),
  );

  const list = await service.list(SUPERADMIN_ACTOR, { page: 1, limit: 20, scope: 'all' });
  assert.equal(list.total, 2);
  assert.equal(list.scopeCounts.superadmin, 1);

  const revoked = await service.revoke(SUPERADMIN_ACTOR, 'sess-1');
  assert.equal(revoked.status, 'REVOKED');

  const bulk = await service.revokeAll(SUPERADMIN_ACTOR);
  assert.equal(bulk.revokedCount, 1);
});

test('security-active-sessions throws not-found and validation errors including page > 10000', async () => {
  const service = new SuperadminSecurityActiveSessionsService(createPortDouble([]));

  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, 'missing-sess'), /was not found/i);
  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, '   '), /non-empty string/i);
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR, { page: 0 }), /Invalid active sessions query/i);
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR, { page: 10001 }), /Invalid active sessions query/i);
});

test('security-active-sessions repository fails closed when DataSource is uninitialized', async () => {
  const repo = new SuperadminSecurityActiveSessionsReadRepository();
  const service = new SuperadminSecurityActiveSessionsService(repo);
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-active-sessions rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityActiveSessionsService(createPortDouble([]));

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

test('security-active-sessions does not invalidate cache if revoke transaction fails', async () => {
  let invalidated = 0;
  const sessionUuid = '00000000-0000-4000-8000-000000000077';
  const ds = {
    isInitialized: true,
    async transaction() {
      throw new Error('simulated DB rollback');
    },
  };
  const authContext = {
    async invalidateSession() {
      invalidated++;
    },
    async invalidateAllSessions() {
      invalidated++;
    },
  };
  const repo = new SuperadminSecurityActiveSessionsReadRepository(ds as never, authContext as never);
  await assert.rejects(
    () => repo.revokeSessionAsync(sessionUuid, { actorId: 'a', roleId: 'SUPERADMIN', requestId: '', ipAddress: '' }),
    /Failed to revoke active session/i,
  );
  await assert.rejects(
    () => repo.revokeAllAsync({ actorId: 'a', roleId: 'SUPERADMIN', requestId: '', ipAddress: '' }),
    /Failed to revoke all active sessions/i,
  );
  assert.equal(invalidated, 0);
});

test('security-active-sessions queries authoritative user_sessions and unwraps TypeORM revokeAll tuples', async () => {
  const sessionUuid = '00000000-0000-4000-8000-000000000088';
  const userUuid = '00000000-0000-4000-8000-000000000011';
  const seenSql: string[] = [];
  const invalidated: string[] = [];

  const ds = {
    isInitialized: true,
    async query(sql: string) {
      seenSql.push(sql);
      if (sql.includes('AS all_count')) {
        return [{ all_count: 1, superadmin_count: 1, library_admin_count: 0 }];
      }
      if (sql.includes('AS total')) {
        return [{ total: 1 }];
      }
      return [
        {
          session_id: sessionUuid,
          actor_id: userUuid,
          ip_address: '127.0.0.1',
          user_agent: 'Desktop / Chrome',
          status: 'ACTIVE',
          created_at: '2026-12-23T00:00:00.000Z',
          location: 'Patna',
          role: 'SUPERADMIN',
          user_label: 'Superadmin Owner',
        },
      ];
    },
    async transaction<T>(fn: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<T>) {
      return fn({
        async query(sql: string) {
          seenSql.push(sql);
          if (sql.includes('FOR UPDATE')) {
            return [{
              session_id: sessionUuid,
              actor_id: userUuid,
              ip_address: '127.0.0.1',
              user_agent: 'Desktop / Chrome',
              status: 'ACTIVE',
              created_at: '2026-12-23T00:00:00.000Z',
              location: null,
              role: null,
              user_label: null,
            }];
          }
          if (sql.includes('RETURNING id::text AS session_id')) {
            return [[{ session_id: sessionUuid }, { session_id: '00000000-0000-4000-8000-000000000089' }], 2];
          }
          return [];
        },
      });
    },
  };
  const authContext = {
    async invalidateSession(actorId: string, sid: string) {
      invalidated.push(`${actorId}:${sid}`);
    },
    async invalidateAllSessions() {
      invalidated.push('ALL');
    },
  };

  const repo = new SuperadminSecurityActiveSessionsReadRepository(ds as never, authContext as never);
  const page = await repo.findPageAsync({ page: 1, limit: 20, scope: 'all' });
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0]?.role, 'SUPERADMIN');
  assert.ok(seenSql.every((sql) => !sql.includes('superadmin_security_active_sessions_records')));
  assert.ok(seenSql.some((sql) => sql.includes('public.user_sessions') && sql.includes('revoked_at IS NULL')));

  assert.equal(await repo.findByIdAsync('missing-session-id'), undefined);
  assert.equal(await repo.revokeSessionAsync('missing-session-id', { actorId: userUuid, roleId: 'SUPERADMIN', requestId: '', ipAddress: '' }), null);

  const revoked = await repo.revokeSessionAsync(sessionUuid, { actorId: userUuid, roleId: 'SUPERADMIN', requestId: '', ipAddress: '' });
  assert.equal(revoked?.status, 'REVOKED');
  assert.deepEqual(invalidated, [`${userUuid}:${sessionUuid}`]);

  const bulk = await repo.revokeAllAsync({ actorId: userUuid, roleId: 'SUPERADMIN', requestId: '', ipAddress: '' });
  assert.equal(bulk.revokedCount, 2);
  assert.deepEqual(invalidated, [`${userUuid}:${sessionUuid}`, 'ALL']);
});

test('RAG mapper masks IP octets, PG error mapper maps 23505/22P02, and 8-state mock catalog is complete', () => {
  const rag = mapActiveSessionsToRagMarkdown(
    [
      {
        sessionId: 'sess-abcdef-123456',
        actorId: 'superadmin-1',
        ipAddress: '203.0.113.42',
        userAgent: 'Chrome',
        status: 'ACTIVE',
        createdAt: '2026-06-01T00:00:00.000Z',
        role: 'SUPERADMIN',
      },
    ],
    { all: 1, superadmin: 1, libraryAdmin: 0 },
  );
  assert.match(rag, /203\.0\.\*\.\*/);
  assert.doesNotMatch(rag, /203\.0\.113\.42/);
  assert.match(mapActiveSessionsToRagMarkdown([], { all: 0, superadmin: 0, libraryAdmin: 0 }), /No active sessions/);

  assert.equal(mapActiveSessionPgError({ code: '23505' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapActiveSessionPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapActiveSessionPgError({ code: '22P02' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.BAD_REQUEST);
  assert.equal(mapActiveSessionPgError(new Error('raw'), 'FALLBACK', 'safe').getStatus(), HttpStatus.INTERNAL_SERVER_ERROR);

  assert.deepEqual(Object.keys(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_MOCK_SCENARIOS).sort(), [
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

test('security-active-sessions rejects unknown query params and preserves caller session on revokeAll', async () => {
  const service = new SuperadminSecurityActiveSessionsService(createPortDouble([]));
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR, { page: 1, bogus: 'x' }), /Invalid active sessions query/i);

  const callerSid = '00000000-0000-4000-8000-000000000090';
  const otherSid = '00000000-0000-4000-8000-000000000091';
  const otherUser = '00000000-0000-4000-8000-000000000092';
  const invalidated: string[] = [];
  let seenSql = '';
  let seenParams: unknown[] = [];

  const ds = {
    isInitialized: true,
    async transaction<T>(fn: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<T>) {
      return fn({
        async query(sql: string, params: unknown[] = []) {
          if (sql.includes('UPDATE public.user_sessions')) {
            seenSql = sql;
            seenParams = params;
            return [[{ session_id: otherSid, user_id: otherUser }], 1];
          }
          return [];
        },
      });
    },
  };
  const authContext = {
    async invalidateSession(actorId: string, sid: string) {
      invalidated.push(`${actorId}:${sid}`);
    },
    async invalidateAllSessions() {
      invalidated.push('ALL');
    },
  };

  const repo = new SuperadminSecurityActiveSessionsReadRepository(ds as never, authContext as never);
  const res = await repo.revokeAllAsync({
    actorId: otherUser,
    roleId: 'SUPERADMIN',
    requestId: '',
    ipAddress: '',
    currentSessionId: callerSid,
  });
  assert.equal(res.revokedCount, 1);
  assert.match(seenSql, /id <> \$1::uuid/);
  assert.deepEqual(seenParams, [callerSid]);
  assert.deepEqual(invalidated, [`${otherUser}:${otherSid}`]);
});
