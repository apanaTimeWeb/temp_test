// RESPONSIBILITY: Superadmin module artifact for superadmin-users-security-accounts-runtime.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SuperadminUsersSecurityAccountsSessionRevokeService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-session-revoke.service.js';
import { SuperadminUsersSecurityAccountsHistoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-history-query.service.js';

const actor = '11111111-1111-4111-8111-111111111111';
const ownSession = '22222222-2222-4222-8222-222222222222';
const target = '33333333-3333-4333-8333-333333333333';
const session = '44444444-4444-4444-8444-444444444444';
const key = '55555555-5555-4555-8555-555555555555';
const request = { token: 'test-token', requestId: key, ipAddress: null };

type RevokeArgs = ConstructorParameters<typeof SuperadminUsersSecurityAccountsSessionRevokeService>;
type HistoryArgs = ConstructorParameters<typeof SuperadminUsersSecurityAccountsHistoryQueryService>;

function fixture(options: { missingEvent?: boolean; deny?: boolean; eventFailure?: boolean; replay?: boolean } = {}) {
  const calls: string[] = [];
  const tx = { queryRunner: { isTransactionActive: true } };
  const grant = { actorId: actor, sessionId: ownSession, expiresAtMs: Date.now() + 60000, evidence: { roleId: actor } };
  const identity: RevokeArgs[0] = { async verifyAccessToken() { calls.push('verify'); return grant; } };
  const policy = { async authorize() { calls.push('authorize'); if (options.deny) throw Error('FORBIDDEN'); return grant; } } as unknown as RevokeArgs[1];
  const owner: RevokeArgs[2] = {
    async revoke(t: unknown, u: string, s: string, r: number) {
      assert.equal(t, tx); assert.equal(u, target); assert.equal(s, session);
      calls.push('write'); return { id: s, revision: r + 1 };
    },
  };
  const retry = {
    async runAuthorizedReceipt(scope: { actorId: string; scopeKey: string; fingerprint: string }, auth: (t: unknown) => Promise<unknown>, work: (t: unknown) => Promise<unknown>) {
      assert.equal(scope.actorId, actor); assert.equal(scope.scopeKey, target); assert.equal(scope.fingerprint.length, 64);
      calls.push('transaction'); await auth(tx);
      if (options.replay) return { value: { id: session, revision: 2 }, replayed: true };
      const value = await work(tx); await auth(tx); calls.push('complete'); return { value };
    },
  } as unknown as RevokeArgs[3];
  const leases = { async acquire() { calls.push('lease'); return { async release() { calls.push('release'); return 'RELEASED'; } }; } } as unknown as RevokeArgs[4];
  const audit: RevokeArgs[5] = {
    async append(t: unknown, change: { resourceId: string; newValue: unknown }) {
      assert.equal(t, tx); assert.equal(change.resourceId, session); assert.deepEqual(change.newValue, { revision: 2, revoked: true });
      calls.push('audit'); return key;
    },
  };
  const event: NonNullable<RevokeArgs[8]> = {
    async append(t: unknown, value: unknown) {
      assert.equal(t, tx); assert.deepEqual(value, { id: session, revision: 2, requestId: key });
      calls.push('event'); if (options.eventFailure) throw Error('EVENT_FAILED');
    },
  };
  const service = new SuperadminUsersSecurityAccountsSessionRevokeService(
    identity, policy, owner, retry, leases, audit, 'session.revoke', () => {}, options.missingEvent ? undefined : event,
  );
  return { service, calls };
}

test('authorized revocation stages write, redacted audit and event before completion', async () => {
  const f = fixture();
  assert.deepEqual(await f.service.revoke(request, target, session, 1, key), { id: session, revision: 2 });
  assert.deepEqual(f.calls, ['verify', 'lease', 'transaction', 'authorize', 'write', 'authorize', 'audit', 'event', 'authorize', 'complete', 'release']);
});

test('missing event binding and self logout fail before mutation', async () => {
  const f = fixture({ missingEvent: true });
  await assert.rejects(f.service.revoke(request, target, session, 1, key), /EVENT_CONTRACT_MISSING/);
  assert.deepEqual(f.calls, []);
  const g = fixture();
  await assert.rejects(g.service.revoke(request, actor, ownSession, 1, key), /SELF_LOGOUT_REQUIRED/);
  assert.deepEqual(g.calls, ['verify']);
});

test('denial prevents write and replay reauthorizes without repeating effects', async () => {
  const f = fixture({ deny: true });
  await assert.rejects(f.service.revoke(request, target, session, 1, key), /FORBIDDEN/);
  assert.ok(!f.calls.includes('write'));
  assert.equal(f.calls.at(-1), 'release');
  const g = fixture({ replay: true });
  assert.deepEqual(await g.service.revoke(request, target, session, 1, key), { id: session, revision: 2 });
  assert.ok(g.calls.includes('authorize'));
  assert.ok(!g.calls.includes('write'));
});

test('event error propagates rather than completing receipt and lease releases', async () => {
  const f = fixture({ eventFailure: true });
  await assert.rejects(f.service.revoke(request, target, session, 1, key), /EVENT_FAILED/);
  assert.ok(!f.calls.includes('complete'));
  assert.equal(f.calls.at(-1), 'release');
});

test('security history uses distinct trusted permissions and rechecks identity after read', async () => {
  const tx = { queryRunner: { isTransactionActive: true } } as unknown as Parameters<SuperadminUsersSecurityAccountsHistoryQueryService['logins']>[0];
  const calls: string[] = [];
  const grant = { actorId: actor, sessionId: ownSession, expiresAtMs: Date.now() + 60000 };
  const policy = { async authorize(_t: unknown, _token: unknown, k: string) { calls.push(k); return grant; } } as unknown as HistoryArgs[0];
  const repo = { async logins() { calls.push('read'); return { items: [] }; } } as unknown as HistoryArgs[1];
  const service = new SuperadminUsersSecurityAccountsHistoryQueryService(policy, repo, { sessions: 'sessions.read', logins: 'logins.read', enrollments: 'mfa.read' });
  assert.deepEqual(await service.logins(tx, 'token', target, 1, 10), { items: [] });
  assert.deepEqual(calls, ['logins.read', 'read', 'logins.read']);
  assert.throws(() => new SuperadminUsersSecurityAccountsHistoryQueryService(policy, repo, { sessions: 'same', logins: 'same', enrollments: 'mfa.read' }), /CONFIG_INVALID/);
});
