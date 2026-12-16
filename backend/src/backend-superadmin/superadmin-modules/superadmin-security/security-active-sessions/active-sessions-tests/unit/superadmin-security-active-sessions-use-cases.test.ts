// RESPONSIBILITY: Behavioral unit tests for superadmin-security-active-sessions (zero in-memory production state).

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';
import {
  SuperadminSecurityActiveSessionsService,
  type ActiveSessionsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';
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

test('security-active-sessions throws not-found and validation errors on invalid sessionId or query', async () => {
  const service = new SuperadminSecurityActiveSessionsService(createPortDouble([]));

  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, 'missing-sess'), /was not found/i);
  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, '   '), /non-empty string/i);
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR, { page: 0 }), /Invalid active sessions query/i);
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
