import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';
import { PublicAuthSignInService } from '../../sign-in-services/public-auth-sign-in.service.ts';

function createSignInDataSource() {
  const attempts: Array<{ userId: string | null; status: string; reason: string | null }> = [];
  const sessions: Array<{ id: string; userId: string }> = [];
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  const dataSource = {
    isInitialized: true,
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        async query(sql: string, params: unknown[] = []) {
          if (sql.includes('FROM public.users')) {
            if (params[0] === 'owner@takshila.org') {
              return [{ id: '11111111-1111-1111-1111-111111111111', email: 'owner@takshila.org', display_name: 'Aarav Mehta', password_hash: passwordHash, status: 'ACTIVE' }];
            }
            return [];
          }
          if (sql.includes('FROM public.role_user_assignments')) {
            return [{ role_name: 'superadmin' }, { role_name: 'admin' }];
          }
          if (sql.includes('INSERT INTO public.user_sessions')) {
            sessions.push({ id: String(params[0]), userId: String(params[1]) });
            return [];
          }
          if (sql.includes('INSERT INTO public.user_login_attempts')) {
            attempts.push({ userId: (params[1] as string | null) ?? null, status: String(params[4]), reason: (params[5] as string | null) ?? null });
            return [];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;
  return { dataSource, attempts, sessions };
}

test('auth-sign-in verifies password via DataSource, enforces authoritative role assignment, and records attempts/session', async () => {
  const { dataSource, attempts, sessions } = createSignInDataSource();
  const service = new PublicAuthSignInService(dataSource);

  const ok = await service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, 'idem-1');
  assert.equal(ok.success, true);
  assert.equal(ok.data.role, 'superadmin');
  assert.equal(sessions.length, 1);

  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'manager' }),
    /ROLE_NOT_ASSIGNED/,
  );
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'WrongPassword1', role: 'superadmin' }),
    /INVALID_CREDENTIALS/,
  );
  assert.equal(attempts.length, 3);

  const unconfigured = new PublicAuthSignInService();
  await assert.rejects(
    () => unconfigured.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
    /DATABASE_UNAVAILABLE/,
  );
});
