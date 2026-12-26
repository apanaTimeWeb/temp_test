// RESPONSIBILITY: Unit specification covering 8 states, RAG envelope, actor auth, PG 42P08 casts, targeted cache invalidation, audit/outbox, and error mapping for admin-settings-security.

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSECURITY_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/fixtures/admin-settings-security-8states.fixture.js';
import { createAdminSettingsSecurityHarness } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/harness/admin-settings-security.harness.js';
import { AdminSettingsSecurityQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-query.controller.js';
import { mapAdminSettingsSecurityListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-rag.mapper.js';
import { AdminSettingsSecurityEventMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-event.mapper.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecuritySessionReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-read.repository.js';
import { AdminSettingsSecuritySessionWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-write.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';
import {
  AdminSettingsSecurityConflictException,
  AdminSettingsSecurityNotFoundException,
  AdminSettingsSecurityUnauthorizedException,
  AdminSettingsSecurityValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SESSION_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

describe('AdminSettingsSecurity unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSECURITY_8_STATES.empty.total, 0);
    const harness = createAdminSettingsSecurityHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('redacts extended PII/ipAllowlist and preserves envelope on GET /policy?format=rag', async () => {
    const rag = mapAdminSettingsSecurityListToRag([
      {
        id: LIB_ID, actionTitle: 'MFA Policy Update', userEmail: 'm@lib.org', actorEmail: 'a@lib.org',
        account: 'm@lib.org', ipAddress: '203.0.113.5', ipAllowlist: ['203.0.113.0/24'], mfaRequired: true,
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].title, 'MFA Policy Update');
    for (const k of ['userEmail', 'actorEmail', 'account', 'ipAddress', 'ipAllowlist']) assert.equal(k in rag[0].metadata, false);
    assert.equal(rag[0].metadata.mfaRequired, true);

    const ctrl = new AdminSettingsSecurityQueryController({
      getPolicy: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: ACTOR_ID,
        data: { id: LIB_ID, libraryId: LIB_ID, mfaRequired: true, ipAllowlist: ['10.0.0.1'], sessionTimeoutMinutes: 60 },
      }),
    } as unknown as AdminSettingsSecurityService);
    const envRes = (await ctrl.getPolicy(LIB_ID, { format: 'rag' })) as { success: boolean; format: string; data: { id: string; metadata: Record<string, unknown> } };
    assert.equal(envRes.success, true);
    assert.equal(envRes.format, 'rag');
    assert.notEqual(envRes.data.id, LIB_ID);
    assert.equal('ipAllowlist' in envRes.data.metadata, false);
    assert.equal('libraryId' in envRes.data.metadata, false);

    const listCtrl = new AdminSettingsSecurityQueryController({
      listFraudAlerts: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: ACTOR_ID,
        data: [{ id: 'a1', title: 'Alert', details: 'from user@example.com 9876543210', libraryId: LIB_ID, branchId: BRANCH_ID }],
      }),
    } as unknown as AdminSettingsSecurityService);
    const listRag = (await listCtrl.listFraudAlerts(LIB_ID, undefined, { format: 'rag' })) as { success: boolean; format: string; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(listRag.success, true);
    assert.equal(listRag.format, 'rag');
    assert.equal('details' in listRag.data[0].metadata, false);
    assert.equal('libraryId' in listRag.data[0].metadata, false);
  });

  it('upsertPolicy enforces actor, FOR UPDATE lock, IP/CIDR validation, audit/outbox, and maps PG 23505 to 409', async () => {
    let locked = false;
    const events: string[] = [];
    let audits = 0;
    const readRepo = {
      findPolicyByLibraryId: async () => null,
      findPolicyForUpdate: async () => {
        locked = true;
        return { id: LIB_ID, libraryId: LIB_ID, mfaRequired: true, sessionTimeoutMinutes: 30, maxFailedAttempts: 3, ipAllowlist: ['10.0.0.1'], updatedAt: new Date().toISOString() };
      },
    } as unknown as AdminSettingsSecurityReadRepository;
    const writeRepo = {
      upsertPolicy: async (_m: EntityManager, input: Record<string, unknown>) => ({ id: LIB_ID, ...input, updatedAt: new Date().toISOString() }),
      writeAuditLog: async () => { audits += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminSettingsSecurityWriteRepository;
    const ds = { isInitialized: true, manager: {}, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminSettingsSecurityService(ds, readRepo, writeRepo, {} as AdminSettingsSecuritySessionReadRepository, {} as AdminSettingsSecuritySessionWriteRepository);

    const def = await service.getPolicy(LIB_ID);
    assert.equal(def.data.sessionTimeoutMinutes, 60);

    await assert.rejects(() => service.upsertPolicy(LIB_ID, { sessionTimeoutMinutes: 45 }), AdminSettingsSecurityUnauthorizedException);
    await assert.rejects(() => service.upsertPolicy(LIB_ID, { ipAllowlist: ['not-an-ip!'] }, ACTOR), AdminSettingsSecurityValidationException);

    const updated = await service.upsertPolicy(LIB_ID, { sessionTimeoutMinutes: 45 }, ACTOR);
    assert.equal(locked, true);
    assert.equal(updated.data.mfaRequired, true);
    assert.equal(audits, 1);
    assert.deepEqual(events, ['ADMIN.SETTINGS_SECURITY.POLICY_UPDATED']);

    const conflictService = new AdminSettingsSecurityService(
      ds, readRepo, { ...writeRepo, upsertPolicy: async () => { throw { driverError: { code: '23505' } }; } } as unknown as AdminSettingsSecurityWriteRepository,
      {} as AdminSettingsSecuritySessionReadRepository, {} as AdminSettingsSecuritySessionWriteRepository,
    );
    await assert.rejects(() => conflictService.upsertPolicy(LIB_ID, { sessionTimeoutMinutes: 45 }, ACTOR), AdminSettingsSecurityConflictException);
  });

  it('listFraudAlerts validates UUID and pagination bounds', async () => {
    const readRepo = { listFraudAlerts: async () => ({ items: [], total: 0 }) } as unknown as AdminSettingsSecurityReadRepository;
    const service = new AdminSettingsSecurityService(
      { isInitialized: true, manager: {} } as unknown as DataSource,
      readRepo, {} as AdminSettingsSecurityWriteRepository, {} as AdminSettingsSecuritySessionReadRepository, {} as AdminSettingsSecuritySessionWriteRepository,
    );
    await assert.rejects(() => service.listFraudAlerts('bad'), AdminSettingsSecurityValidationException);
    await assert.rejects(() => service.listFraudAlerts(LIB_ID, BRANCH_ID, { limit: 500 }), AdminSettingsSecurityValidationException);
    const res = await service.listFraudAlerts(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('enforces actor, self-lockout guard, 404 on missing session, and emits audit/outbox on revoke & lock', async () => {
    const events: string[] = [];
    let audits = 0;
    const writeRepo = {
      updateUserLockStatus: async (_m: EntityManager, input: { targetUserId: string; status: 'ACTIVE' | 'LOCKED' }) => ({
        id: input.targetUserId, displayName: 'Branch Manager', email: 'bm@lib.org', role: 'Manager',
        status: input.status, lockedAt: input.status === 'LOCKED' ? new Date().toISOString() : null, lockReason: 'Compromised',
      }),
      writeAuditLog: async () => { audits += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminSettingsSecurityWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const missingSessSvc = new AdminSettingsSecurityService(
      ds, {} as AdminSettingsSecurityReadRepository, writeRepo, {} as AdminSettingsSecuritySessionReadRepository,
      { revokeSession: async () => null } as unknown as AdminSettingsSecuritySessionWriteRepository,
    );
    await assert.rejects(() => missingSessSvc.revokeSession(LIB_ID, SESSION_ID), AdminSettingsSecurityUnauthorizedException);
    await assert.rejects(() => missingSessSvc.revokeSession(LIB_ID, SESSION_ID, ACTOR), AdminSettingsSecurityNotFoundException);
    await assert.rejects(() => missingSessSvc.updateUserStatus(LIB_ID, USER_ID, { actorId: USER_ID }, { status: 'LOCKED' }), AdminSettingsSecurityValidationException);

    const okSvc = new AdminSettingsSecurityService(
      ds, {} as AdminSettingsSecurityReadRepository, writeRepo, {} as AdminSettingsSecuritySessionReadRepository,
      {
        revokeSession: async () => ({ id: SESSION_ID, userId: USER_ID }),
        revokeOtherSessions: async () => ({ revokedCount: 2, sessions: [{ id: SESSION_ID, userId: USER_ID }] }),
      } as unknown as AdminSettingsSecuritySessionWriteRepository,
    );
    await okSvc.revokeSession(LIB_ID, SESSION_ID, ACTOR);
    await okSvc.revokeOtherSessions(LIB_ID, undefined, ACTOR);
    await okSvc.updateUserStatus(LIB_ID, USER_ID, ACTOR, { status: 'LOCKED', reason: 'Compromised' });
    assert.equal(audits, 3);
    assert.deepEqual(events, [
      'ADMIN.SETTINGS_SECURITY.SESSION_REVOKED',
      'ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED',
      'ADMIN.SETTINGS_SECURITY.USER_STATUS_UPDATED',
    ]);
  });

  it('SQL uses explicit PG 42P08 casts, ON CONFLICT (library_id), severity::text, tie-breakers, and targeted invalidateSession', async () => {
    const sqls: string[] = [];
    const invalidated: string[] = [];
    let globalWipeCalled = false;
    const authCtx = {
      invalidateSession: async (u: string, s: string) => { invalidated.push(`${u}:${s}`); },
      invalidateAllSessions: async () => { globalWipeCalled = true; },
      invalidateUser: async () => {},
    } as unknown as CoreAuthorizationContextService;
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('INSERT INTO public.admin_security_policies')) {
          return [{ id: LIB_ID, library_id: LIB_ID, mfa_required: true, session_timeout_minutes: 60, max_failed_attempts: 5, ip_allowlist: [], updated_at: new Date().toISOString() }];
        }
        if (sql.includes('UPDATE public.user_sessions s')) {
          return [{ id: SESSION_ID, user_id: USER_ID }];
        }
        if (sql.includes('UPDATE public.users u')) {
          return [{ id: USER_ID, display_name: 'BM', email: 'bm@lib.org', user_role: 'Manager', status: 'LOCKED', locked_at: new Date().toISOString(), lock_reason: 'x' }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mapper = new AdminSettingsSecurityMapper();
    const eventMapper = new AdminSettingsSecurityEventMapper();
    const readRepo = new AdminSettingsSecurityReadRepository(mapper, eventMapper);
    const writeRepo = new AdminSettingsSecurityWriteRepository(mapper, authCtx);
    const sessWriteRepo = new AdminSettingsSecuritySessionWriteRepository(authCtx);

    await writeRepo.upsertPolicy(manager, { libraryId: LIB_ID, mfaRequired: true, sessionTimeoutMinutes: 60, maxFailedAttempts: 5, ipAllowlist: [] });
    await writeRepo.updateUserLockStatus(manager, { libraryId: LIB_ID, targetUserId: USER_ID, status: 'LOCKED', reason: 'x' });
    const bulkRes = await sessWriteRepo.revokeOtherSessions(manager, LIB_ID);
    await readRepo.listFraudAlerts(manager, LIB_ID);
    await readRepo.listSecurityEvents(manager, LIB_ID, 'account');

    assert.ok(sqls[0].includes('ON CONFLICT (library_id) WHERE deleted_at IS NULL'));
    assert.ok(sqls[1].includes('$3::text') && sqls[1].includes('$4::text'));
    assert.equal(globalWipeCalled, false);
    assert.deepEqual(invalidated, []);
    await sessWriteRepo.invalidateSessionsCache(bulkRes.sessions);
    assert.deepEqual(invalidated, [`${USER_ID}:${SESSION_ID}`]);
    assert.ok(sqls.some((s) => s.includes('fa.severity::text') && s.includes('b.library_id = fa.library_id') && s.includes('fa.created_at DESC, fa.id DESC')));
    const outboxCalls: Array<{ sql: string; params: unknown[] }> = [];
    const outboxMgr = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('outbox_events')) outboxCalls.push({ sql, params });
        return [];
      },
    } as unknown as EntityManager;
    await writeRepo.writeOutboxEvent(outboxMgr, { eventType: 'ADMIN.SETTINGS_SECURITY.POLICY_UPDATED', aggregateId: LIB_ID, payload: { libraryId: LIB_ID } });
    assert.equal(outboxCalls.length, 1);
    assert.equal(outboxCalls[0].sql.includes('$6::int'), true);
    assert.equal(outboxCalls[0].params[5], 1);
    assert.ok(sqls.some((s) => s.includes("NOT ILIKE '%TWO_FACTOR%'") && s.includes("NOT ILIKE '%POLICY%'") && s.includes('a.occurred_at DESC, a.id DESC')));
  });

  it('masks email and IP PII across managed users, fraud alerts, sessions, failed logins, and events mappers', () => {
    const mapper = new AdminSettingsSecurityMapper();
    const eventMapper = new AdminSettingsSecurityEventMapper();
    const now = '2026-12-10T10:00:00.000Z';

    const user = mapper.toManagedUserDomain({
      id: USER_ID, display_name: 'Aarav', email: 'aarav@library.org', user_role: 'Manager', status: 'ACTIVE', locked_at: null, lock_reason: null,
    });
    assert.equal(user.email, 'a***@library.org');

    const alert = mapper.toFraudAlertDomain({
      id: SESSION_ID, library_id: LIB_ID, branch_id: BRANCH_ID, branch_name: 'Main', severity: 'HIGH', entity_type: 'PAYMENT',
      action_title: 'Override', target_entity: 'PAY-1', old_value: null, new_value: null, manager_name: 'Aarav', manager_role: 'Manager',
      justification_notes: null, ip_address: '203.0.113.42', created_at: now,
    });
    assert.equal(alert.ipAddress, '203.0.113.x');

    const session = eventMapper.toSessionDomain({
      id: SESSION_ID, user_id: USER_ID, user_name: 'Aarav', user_email: 'aarav@library.org', user_role: 'Manager',
      device: 'Laptop', browser: 'Chrome', location: 'Pune', ip_address: '203.0.113.42', last_seen_at: now, started_at: now,
    });
    assert.equal(session.userEmail, 'a***@library.org');
    assert.equal(session.ipAddress, '203.0.113.x');

    const failed = eventMapper.toFailedLoginDomain({
      id: SESSION_ID, user_id: null, account: 'unknown@library.org', ip_address: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
      device: 'Phone', browser: 'Safari', failure_reason: 'BAD_PASSWORD', occurred_at: now,
    });
    assert.equal(failed.account, 'u***@library.org');
    assert.equal(failed.ipAddress, '2001:0db8:85a3:****');

    const ev = eventMapper.toSecurityEventDomain({
      id: SESSION_ID, operation: 'SESSION_REVOKED', outcome: 'SUCCESS', actor_name: 'Admin', actor_email: 'admin@library.org',
      resource_type: 'USER_SESSION', resource_id: SESSION_ID, reason: 'Compromised', ip_address: '10.0.0.15', occurred_at: now,
    });
    assert.equal(ev.actorEmail, 'a***@library.org');
    assert.equal(ev.ipAddress, '10.0.0.x');
  });

  it('keeps EN and HI error/message catalogs in 1:1 parity', () => {
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-security/security-locales/en/admin-settings-security-${kind}.json`, 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-security/security-locales/hi/admin-settings-security-${kind}.json`, 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
    }
  });
});
