import assert from 'node:assert/strict';
import test from 'node:test';

import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthAccountRegistrationCommandController } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-controllers/public-auth-account-registration-command.controller.js';
import {
  PublicAuthRegistrationDatabaseUnavailableException,
  PublicAuthRegistrationEmailConflictException,
  PublicAuthRegistrationIdempotencyConflictException,
  PublicAuthRegistrationPhoneConflictException,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-exceptions/public-auth-registration.exceptions.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';
import { PublicAuthAccountRegistrationCreateTable1796600000001 } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.js';

import type { ArgumentsHost } from '@nestjs/common';
import type { DataSource } from 'typeorm';

function createRegistrationDataSource() {
  const usersByEmail = new Map<string, { id: string; email: string; phone: string }>();
  const regsByKey = new Map<string, Record<string, unknown>>();
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  const outbox: Array<{ eventType: string }> = [];
  const auditLogs: Array<{ action: string; entityType: string }> = [];

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(String(params[0]));
      return hit
        ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, response_status: hit.responseStatus, response_payload: hit.responsePayload }]
        : [];
    }
    if (sql.includes('INSERT INTO public.idempotency_keys')) {
      idempotency.set(String(params[2]), {
        requestFingerprint: String(params[3]),
        responseStatus: Number(params[4]),
        responsePayload: JSON.parse(String(params[5])),
      });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outbox.push({ eventType: String(params[2]) });
      return [];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]) });
      return [];
    }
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
  };

  const dataSource = {
    isInitialized: true,
    manager: { query },
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  } as unknown as DataSource;
  return { dataSource, outbox, auditLogs, regsByKey };
}

test('auth-account-registration persists user & registration, binds idempotency to payload, and blocks duplicate email/phone', async () => {
  const { dataSource, outbox, auditLogs, regsByKey } = createRegistrationDataSource();
  const service = new PublicAuthAccountRegistrationService(dataSource);
  const payload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: 'owner@takshila.org',
    phone: '+91 9876543210',
    password: 'Password123',
  };
  const key1 = '11111111-1111-4111-8111-111111111111';
  const key2 = '22222222-2222-4222-8222-222222222222';
  const key3 = '33333333-3333-4333-8333-333333333333';

  const first = await service.register(payload, key1);
  const replay = await service.register(payload, key1);
  assert.equal(first.success, true);
  assert.ok(first.requestId.length > 0);
  assert.equal(first.data.registrationId, replay.data.registrationId);
  assert.equal(first.data.status, 'PENDING_WIZARD');
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.REGISTRATION.CREATED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.REGISTRATION.CREATED' && e.entityType === 'public_auth_registration'), true);
  assert.equal(regsByKey.get(key1)?.owner_name, 'Aarav Mehta');

  await assert.rejects(
    () => service.register({ ...payload, libraryName: 'Changed Library' }, key1),
    (err: unknown) => err instanceof PublicAuthRegistrationIdempotencyConflictException,
  );

  await assert.rejects(
    () => service.register(payload, key2),
    (err: unknown) => err instanceof PublicAuthRegistrationEmailConflictException,
  );

  await assert.rejects(
    () => service.register({ ...payload, email: 'other@takshila.org' }, key3),
    (err: unknown) => err instanceof PublicAuthRegistrationPhoneConflictException,
  );

  const unconfigured = new PublicAuthAccountRegistrationService();
  await assert.rejects(
    () => unconfigured.register(payload, key1),
    (err: unknown) => err instanceof PublicAuthRegistrationDatabaseUnavailableException,
  );
});

test('account registration maps concurrent PostgreSQL 23505 unique violations to 409 conflicts', async () => {
  const makeRaceDataSource = (constraint: string): DataSource =>
    ({
      isInitialized: true,
      manager: { query: async () => [] },
      async transaction<T>(fn: (manager: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
        return fn({
          query: async (sql: string) => {
            if (sql.includes('FROM public.roles')) {
              return [{ id: '22222222-2222-2222-2222-222222222222' }];
            }
            if (sql.includes('INSERT INTO public.users')) {
              const err = new Error('duplicate key value violates unique constraint') as Error & {
                code: string;
                constraint: string;
              };
              err.code = '23505';
              err.constraint = constraint;
              throw err;
            }
            return [];
          },
        });
      },
    }) as unknown as DataSource;

  const racePayload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: 'race@takshila.org',
    phone: '+91 9876543210',
    password: 'Password123',
  };

  await assert.rejects(
    () =>
      new PublicAuthAccountRegistrationService(makeRaceDataSource('uq_users_email')).register(
        racePayload,
        '44444444-4444-4444-8444-444444444444',
      ),
    (err: unknown) => err instanceof PublicAuthRegistrationEmailConflictException,
  );

  await assert.rejects(
    () =>
      new PublicAuthAccountRegistrationService(makeRaceDataSource('uq_users_phone')).register(
        racePayload,
        '55555555-5555-4555-8555-555555555555',
      ),
    (err: unknown) => err instanceof PublicAuthRegistrationPhoneConflictException,
  );
});

test('account registration migration creates public_auth_registrations with required columns and guarded rollback', async () => {
  const executedSql: string[] = [];
  const qr = {
    isTransactionActive: true,
    query: async (sql: string) => {
      executedSql.push(sql);
      return [];
    },
  };
  const migration = new PublicAuthAccountRegistrationCreateTable1796600000001();
  await migration.up(qr as never);
  await migration.down(qr as never);
  const joinedUp = executedSql.slice(0, 4).join('\n');
  assert.match(joinedUp, /CREATE TABLE IF NOT EXISTS public\."public_auth_registrations"/);
  assert.match(joinedUp, /"idempotency_key" text NOT NULL/);
  assert.match(joinedUp, /"library_id" uuid/);
  assert.match(executedSql.slice(4).join('\n'), /Refusing to drop nonempty public_auth_registrations/);
});

test('account registration sanitizes HTML, accepts X-Idempotency-Key header, and serializes ApiFailure via PublicAuthHttpExceptionFilter', async () => {
  const { dataSource, regsByKey } = createRegistrationDataSource();
  const service = new PublicAuthAccountRegistrationService(dataSource);
  const controller = new PublicAuthAccountRegistrationCommandController(service);
  const keyHeader = '66666666-6666-4666-8666-666666666666';
  const result = await controller.register(
    undefined,
    keyHeader,
    {
      ownerName: '<b>Aarav</b> Mehta',
      libraryName: '<script>Takshila</script> Central',
      email: 'clean@takshila.org',
      phone: '+91 9876500000',
      password: 'Password123',
    },
  );
  assert.equal(result.success, true);
  assert.equal(regsByKey.get(keyHeader)?.owner_name, 'Aarav Mehta');
  assert.equal(regsByKey.get(keyHeader)?.library_name, 'Takshila Central');

  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};
  const filter = new PublicAuthHttpExceptionFilter();
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': 'req-test-1' } }),
      getResponse: () => ({
        headersSent: false,
        setHeader: () => undefined,
        status: (code: number) => {
          capturedStatus = code;
          return {
            json: (body: Record<string, unknown>) => {
              capturedBody = body;
            },
          };
        },
      }),
    }),
  } as unknown as ArgumentsHost;

  filter.catch(new PublicAuthRegistrationEmailConflictException(), host);
  assert.equal(capturedStatus, 409);
  assert.equal(capturedBody.success, false);
  assert.equal(capturedBody.errorCode, 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED');
  assert.equal(capturedBody.requestId, 'req-test-1');
});
