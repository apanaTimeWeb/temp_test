import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';
import {
  PublicAuthRegistrationDatabaseUnavailableException,
  PublicAuthRegistrationEmailConflictException,
  PublicAuthRegistrationPhoneConflictException,
} from '../../registration-exceptions/public-auth-registration.exceptions.ts';
import { PublicAuthAccountRegistrationService } from '../../registration-services/public-auth-account-registration.service.ts';

function createRegistrationDataSource() {
  const usersByEmail = new Map<string, { id: string; email: string; phone: string }>();
  const regsByKey = new Map<string, Record<string, unknown>>();
  const dataSource = {
    isInitialized: true,
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        async query(sql: string, params: unknown[] = []) {
          if (sql.includes('FROM public.public_auth_registrations')) {
            const hit = regsByKey.get(String(params[0]));
            return hit ? [hit] : [];
          }
          if (sql.includes('FROM public.users') && sql.includes('email')) {
            const hit = usersByEmail.get(String(params[0]));
            return hit ? [{ id: hit.id }] : [];
          }
          if (sql.includes('FROM public.users') && sql.includes('phone')) {
            const hit = [...usersByEmail.values()].find((u) => u.phone === String(params[0]));
            return hit ? [{ id: hit.id }] : [];
          }
          if (sql.includes('INSERT INTO public.users')) {
            usersByEmail.set(String(params[2]), { id: String(params[0]), email: String(params[2]), phone: String(params[3]) });
            return [];
          }
          if (sql.includes('FROM public.roles')) {
            return [{ id: '22222222-2222-2222-2222-222222222222' }];
          }
          if (sql.includes('INSERT INTO public.public_auth_registrations')) {
            const row = {
              id: String(params[0]),
              owner_name: String(params[1]),
              library_name: String(params[2]),
              email: String(params[3]),
              phone: String(params[4]),
              status: 'PENDING_WIZARD',
              idempotency_key: String(params[5]),
              user_id: String(params[6]),
              created_at: new Date('2026-12-07T00:00:00.000Z'),
            };
            regsByKey.set(String(params[5]), row);
            return [row];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;
  return { dataSource };
}

test('auth-account-registration persists user & registration via repositories, deduplicates idempotency, and blocks duplicate email/phone', async () => {
  const { dataSource } = createRegistrationDataSource();
  const service = new PublicAuthAccountRegistrationService(dataSource);
  const payload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: 'owner@takshila.org',
    phone: '+91 9876543210',
    password: 'Password123',
  };

  const first = await service.register(payload, 'idem-reg-1');
  const replay = await service.register(payload, 'idem-reg-1');
  assert.equal(first.success, true);
  assert.ok(first.requestId.length > 0);
  assert.equal(first.data.registrationId, replay.data.registrationId);
  assert.equal(first.data.status, 'PENDING_WIZARD');

  await assert.rejects(
    () => service.register(payload, 'idem-reg-2'),
    (err: unknown) => err instanceof PublicAuthRegistrationEmailConflictException,
  );

  await assert.rejects(
    () => service.register({ ...payload, email: 'other@takshila.org' }, 'idem-reg-3'),
    (err: unknown) => err instanceof PublicAuthRegistrationPhoneConflictException,
  );

  const unconfigured = new PublicAuthAccountRegistrationService();
  await assert.rejects(
    () => unconfigured.register(payload, 'idem-reg-4'),
    (err: unknown) => err instanceof PublicAuthRegistrationDatabaseUnavailableException,
  );
});
