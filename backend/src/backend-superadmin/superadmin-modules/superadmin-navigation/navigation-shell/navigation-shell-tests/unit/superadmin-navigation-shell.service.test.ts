// RESPONSIBILITY: Behavioral unit tests for superadmin-navigation/navigation-shell service contracts.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SuperadminNavigationShellService,
  type NavigationShellActorContext,
  type NavigationShellStorePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-services/superadmin-navigation-shell.service.js';

const ACTOR: NavigationShellActorContext = {
  actorId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  roleId: 'SUPERADMIN',
  requestId: '33333333-3333-4333-8333-333333333333',
  ipAddress: '127.0.0.1',
};

test('navigation shell service enforces DTO validation, pagination, idempotency, and sign-out', async () => {
  const calls: string[] = [];
  const store: NavigationShellStorePort = {
    async getContext(actorId, roleId) {
      return {
        actorId,
        name: 'Platform Root',
        email: 'root@libraryos.example',
        role: roleId,
        status: 'ACTIVE',
        density: 'comfortable',
        unreadAlertsCount: 1,
        alerts: [
          {
            id: '44444444-4444-4444-8444-444444444444',
            title: 'Backup Complete',
            description: 'Snapshot verified.',
            time: '2026-12-16T00:00:00.000Z',
            tone: 'success',
            unread: true,
          },
        ],
      };
    },
    async listAlerts(_actorId, page, limit) {
      return {
        items: [],
        unreadCount: 0,
        meta: { total: 0, page, limit, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      };
    },
    async updatePreferences(actorId, density) {
      calls.push(`pref:${density}`);
      return { actorId, density };
    },
    async markAlertRead(_actorId, alertId) {
      calls.push(`read:${alertId}`);
      return { id: alertId, unread: false };
    },
    async markAllAlertsRead() {
      calls.push('readAll');
      return { markedCount: 1 };
    },
    async signOut() {
      calls.push('signOut');
      return { signedOut: true };
    },
  };

  const service = new SuperadminNavigationShellService(store);
  const ctxRes = await service.getContext(ACTOR);
  assert.equal(ctxRes.success, true);
  assert.equal(ctxRes.data.name, 'Platform Root');
  assert.equal(ctxRes.data.alerts.length, 1);

  const alertsRes = await service.listAlerts(ACTOR, { page: '2', limit: '10' });
  assert.equal(alertsRes.meta.page, 2);
  assert.equal(alertsRes.meta.limit, 10);

  await assert.rejects(service.updatePreferences(ACTOR, '', { density: 'compact' }), /Idempotency-Key/);
  await assert.rejects(service.updatePreferences(ACTOR, 'key-1', { density: 'huge' }), /Invalid/);

  const prefRes = await service.updatePreferences(ACTOR, 'key-1', { density: 'compact' });
  assert.equal(prefRes.data.density, 'compact');

  await service.markAlertRead(ACTOR, '44444444-4444-4444-8444-444444444444', 'key-2');
  await service.markAllAlertsRead(ACTOR, 'key-3');
  await service.signOut(ACTOR, 'key-4');
  assert.deepEqual(calls, ['pref:compact', 'read:44444444-4444-4444-8444-444444444444', 'readAll', 'signOut']);

  // Deep page > 10000 rejected
  await assert.rejects(service.listAlerts(ACTOR, { page: '10001', limit: '10' }), /Invalid/);
});

test('navigation shell RAG masks email, 8-state mock catalog complete, and repository maps PG errors', async () => {
  const { mapNavigationShellContextToRag, mapNavigationShellAlertsToRag } = await import(
    '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-mappers/superadmin-navigation-shell-rag.mapper.js'
  );
  const { NAV_SHELL_MOCK_CONTEXT, NAV_SHELL_MOCK_SCENARIOS } = await import(
    '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-tests/fixtures/superadmin-navigation-shell-mock-scenarios.js'
  );
  const { SuperadminNavigationShellRepository } = await import(
    '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell.repository.js'
  );
  const { BadRequestException, ConflictException } = await import('@nestjs/common');

  const rag = mapNavigationShellContextToRag(NAV_SHELL_MOCK_CONTEXT);
  assert.doesNotMatch(rag, /root@libraryos\.example/);
  assert.match(rag, /\*\*\*@libraryos\.example/);
  assert.match(mapNavigationShellAlertsToRag([], 0), /No active alerts/);
  assert.equal(Object.keys(NAV_SHELL_MOCK_SCENARIOS).length, 8);

  const conflictRepo = new SuperadminNavigationShellRepository({
    isInitialized: true,
    transaction: async () => {
      throw { code: '23505' };
    },
  } as never);
  await assert.rejects(
    () => conflictRepo.updatePreferences(ACTOR.actorId, 'compact', { requestId: ACTOR.requestId, roleId: ACTOR.roleId, ipAddress: ACTOR.ipAddress }),
    ConflictException,
  );

  const badUuidRepo = new SuperadminNavigationShellRepository({
    isInitialized: true,
    query: async () => {
      throw { code: '22P02' };
    },
  } as never);
  await assert.rejects(() => badUuidRepo.listAlerts(ACTOR.actorId, 1, 10), BadRequestException);

  // Tuple-safe RETURNING unwrapping: TypeORM 1.1.3 returns [rows, affectedCount] on INSERT/UPDATE ... RETURNING
  const auditPayloads: Array<Record<string, unknown>> = [];
  const tupleRepo = new SuperadminNavigationShellRepository({
    isInitialized: true,
    transaction: async (fn: (tx: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<unknown>) =>
      fn({
        query: async (sql: string, params?: unknown[]) => {
          if (sql.includes('INSERT INTO public.superadmin_navigation_shell_alert_reads')) {
            return [[], 0];
          }
          if (sql.includes('UPDATE public.user_sessions')) {
            return [[], 0];
          }
          if (sql.includes('SELECT 1 FROM public.users')) return [{ '?column?': 1 }];
          if (sql.includes('INSERT INTO public.audit_logs')) {
            auditPayloads.push(JSON.parse(String(params?.[6] ?? '{}')) as Record<string, unknown>);
          }
          return [];
        },
      }),
  } as never);
  const markAllRes = await tupleRepo.markAllAlertsRead(ACTOR.actorId, {
    requestId: ACTOR.requestId,
    roleId: ACTOR.roleId,
    ipAddress: ACTOR.ipAddress,
  });
  assert.equal(markAllRes.markedCount, 0, 'empty tuple [[], 0] must yield markedCount=0, not 2');

  await tupleRepo.signOut(ACTOR.actorId, ACTOR.sessionId, {
    requestId: ACTOR.requestId,
    roleId: ACTOR.roleId,
    ipAddress: ACTOR.ipAddress,
  });
  assert.equal(auditPayloads[1]?.sessionRevoked, false, 'empty tuple [[], 0] must record sessionRevoked=false');
});
