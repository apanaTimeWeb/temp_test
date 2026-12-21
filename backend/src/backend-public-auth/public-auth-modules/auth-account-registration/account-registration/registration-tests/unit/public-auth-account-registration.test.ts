import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import test from 'node:test';

import { HttpException, HttpStatus, type ArgumentsHost } from '@nestjs/common';

import { AUTH_DOMAIN_EVENT_TYPES, EVENT_REGISTRY } from '@/core/event-registry.constants.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthAccountRegistrationCommandController } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-controllers/public-auth-account-registration-command.controller.js';
import {
  PublicAuthRegistrationDatabaseUnavailableException,
  PublicAuthRegistrationEmailConflictException,
  PublicAuthRegistrationIdempotencyConflictException,
  PublicAuthRegistrationPhoneConflictException,
  PublicAuthRegistrationRoleProvisioningException,
  PublicAuthRegistrationTransactionFailedException,
  PublicAuthRegistrationValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-exceptions/public-auth-registration.exceptions.js';
import { PublicAuthAccountRegistrationCreateTable1796600000001 } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';
import { PUBLIC_AUTH_REGISTRATION_MOCK_SCENARIOS } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-tests/fixtures/public-auth-registration-mock-scenarios.js';

import type { DataSource } from 'typeorm';

function createRegistrationDataSource(opts?: { hasAdminRole?: boolean }) {
  const hasAdminRole = opts?.hasAdminRole ?? true;
  const usersByEmail = new Map<string, { id: string; email: string; phone: string; passwordHash: string }>();
  const regsByKey = new Map<string, Record<string, unknown>>();
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  const outbox: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
  const auditLogs: Array<{ action: string; entityType: string; requestId: string | null }> = [];
  const lockCalls: string[] = [];
  let statementTimeoutApplied = false;

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('SET LOCAL statement_timeout')) {
      statementTimeoutApplied = true;
      return [];
    }
    if (sql.includes('pg_advisory_xact_lock')) {
      lockCalls.push(String(params[0]));
      return [];
    }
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
      outbox.push({ eventType: String(params[2]), payload: JSON.parse(String(params[4])) as Record<string, unknown> });
      return [];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]), requestId: params[6] ? String(params[6]) : null });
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
      usersByEmail.set(String(params[2]), { id: String(params[0]), email: String(params[2]), phone: String(params[3]), passwordHash: String(params[4]) });
      return [];
    }
    if (sql.includes('FROM public.roles')) {
      return hasAdminRole ? [{ id: '22222222-2222-2222-2222-222222222222' }] : [];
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
  return {
    dataSource,
    usersByEmail,
    outbox,
    auditLogs,
    regsByKey,
    lockCalls,
    wasTimeoutApplied: () => statementTimeoutApplied,
  };
}

function invokeFilter(exception: unknown, requestId = 'req-test-1'): { status: number; body: Record<string, unknown> } {
  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};
  const filter = new PublicAuthHttpExceptionFilter();
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': requestId } }),
      getResponse: () => ({
        headersSent: false,
        setHeader: () => undefined,
        status: (code: number) => {
          capturedStatus = code;
          return { json: (body: Record<string, unknown>) => { capturedBody = body; } };
        },
      }),
    }),
  } as unknown as ArgumentsHost;
  filter.catch(exception, host);
  return { status: capturedStatus, body: capturedBody };
}

test('auth-account-registration persists user & registration, binds idempotency to payload+password, sets locks & audit requestId, and blocks duplicates', async () => {
  const ctx = createRegistrationDataSource();
  const service = new PublicAuthAccountRegistrationService(ctx.dataSource);
  const payload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: ' Owner@Takshila.org ',
    phone: '+91 9876543210',
    password: 'Password123',
  };
  const key1 = '11111111-1111-4111-8111-111111111111';
  const key2 = '22222222-2222-4222-8222-222222222222';
  const key3 = '33333333-3333-4333-8333-333333333333';
  const reqId = '99999999-9999-4999-8999-999999999999';

  const first = await service.register(payload, key1, { requestId: reqId });
  const storedUser = ctx.usersByEmail.get('owner@takshila.org');
  assert.ok(storedUser);
  const [salt, hashHex] = storedUser.passwordHash.split(':');
  assert.ok(salt && hashHex);
  assert.equal(timingSafeEqual(scryptSync(payload.password, salt, 64), Buffer.from(hashHex, 'hex')), true);

  let replayFlag = false;
  const replay = await service.register(payload, key1, { onReplay: () => { replayFlag = true; } });
  assert.equal(first.success, true);
  assert.equal(first.requestId, reqId);
  assert.equal(first.data.registrationId, replay.data.registrationId);
  assert.equal(first.data.status, 'PENDING_WIZARD');
  assert.equal(replayFlag, true);
  assert.equal(ctx.wasTimeoutApplied(), true);
  assert.deepEqual(ctx.lockCalls.slice(0, 3), [...ctx.lockCalls.slice(0, 3)].sort((a, b) => a.localeCompare(b)));
  assert.equal(ctx.outbox.some((e) => e.eventType === 'AUTH.REGISTRATION.CREATED' && !('email' in e.payload)), true);
  assert.equal(ctx.auditLogs.some((e) => e.action === 'AUTH.REGISTRATION.CREATED' && e.entityType === 'public_auth_registration' && e.requestId === reqId), true);
  assert.equal(ctx.regsByKey.get(key1)?.owner_name, 'Aarav Mehta');

  await assert.rejects(() => service.register({ ...payload, libraryName: 'Changed Library' }, key1), (err: unknown) => err instanceof PublicAuthRegistrationIdempotencyConflictException);
  await assert.rejects(() => service.register({ ...payload, password: 'OtherPassword123' }, key1), (err: unknown) => err instanceof PublicAuthRegistrationIdempotencyConflictException);
  await assert.rejects(() => service.register(payload, key2), (err: unknown) => err instanceof PublicAuthRegistrationEmailConflictException);
  await assert.rejects(() => service.register({ ...payload, email: 'other@takshila.org' }, key3), (err: unknown) => err instanceof PublicAuthRegistrationPhoneConflictException);
  await assert.rejects(() => new PublicAuthAccountRegistrationService().register(payload, key1), (err: unknown) => err instanceof PublicAuthRegistrationDatabaseUnavailableException);
});

test('account registration rejects missing admin role, blank/invalid/mismatched headers, and post-sanitization short names', async () => {
  const noRoleCtx = createRegistrationDataSource({ hasAdminRole: false });
  const noRoleService = new PublicAuthAccountRegistrationService(noRoleCtx.dataSource);
  const validPayload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: 'norole@takshila.org',
    phone: '+91 9876543211',
    password: 'Password123',
  };
  await assert.rejects(
    () => noRoleService.register(validPayload, '77777777-7777-4777-8777-777777777777'),
    (err: unknown) => err instanceof PublicAuthRegistrationRoleProvisioningException,
  );

  const ctx = createRegistrationDataSource();
  const service = new PublicAuthAccountRegistrationService(ctx.dataSource);
  const controller = new PublicAuthAccountRegistrationCommandController(service);

  await assert.rejects(
    () => service.register(validPayload, '   '),
    (err: unknown) => err instanceof PublicAuthRegistrationValidationException,
  );
  await assert.rejects(
    () => service.register(validPayload, 'not-a-uuid'),
    (err: unknown) => err instanceof PublicAuthRegistrationValidationException,
  );
  await assert.rejects(
    () => service.register({ ...validPayload, ownerName: '<b>A</b>' }, '88888888-8888-4888-8888-888888888888'),
    (err: unknown) => err instanceof PublicAuthRegistrationValidationException,
  );
  await assert.rejects(
    () => controller.register('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', validPayload),
    (err: unknown) => err instanceof PublicAuthRegistrationValidationException,
  );
});

test('account registration maps concurrent PostgreSQL 23505 unique violations to 409 conflicts and sanitizes unexpected DB errors', async () => {
  const makeRaceDataSource = (errFactory: () => Error): DataSource =>
    ({
      isInitialized: true,
      manager: { query: async () => [] },
      async transaction<T>(fn: (manager: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
        return fn({
          query: async (sql: string) => {
            if (sql.includes('FROM public.roles')) return [{ id: '22222222-2222-2222-2222-222222222222' }];
            if (sql.includes('INSERT INTO public.users')) throw errFactory();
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
    () => new PublicAuthAccountRegistrationService(makeRaceDataSource(() => Object.assign(new Error('dup'), { code: '23505', constraint: 'uq_users_email' }))).register(racePayload, '44444444-4444-4444-8444-444444444444'),
    (err: unknown) => err instanceof PublicAuthRegistrationEmailConflictException,
  );
  await assert.rejects(
    () => new PublicAuthAccountRegistrationService(makeRaceDataSource(() => Object.assign(new Error('dup'), { code: '23505', constraint: 'uq_users_phone' }))).register(racePayload, '55555555-5555-4555-8555-555555555555'),
    (err: unknown) => err instanceof PublicAuthRegistrationPhoneConflictException,
  );
  await assert.rejects(
    () => new PublicAuthAccountRegistrationService(makeRaceDataSource(() => new Error('secret sql text'))).register(racePayload, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
    (err: unknown) => err instanceof PublicAuthRegistrationTransactionFailedException,
  );
});

test('account registration migration, host event registry, EN/HI locales, 8-state mocks, replay header, and filter redaction hold', async () => {
  const executedSql: string[] = [];
  const migration = new PublicAuthAccountRegistrationCreateTable1796600000001();
  await migration.up({ isTransactionActive: true, query: async (sql: string) => { executedSql.push(sql); return []; } } as never);
  await migration.down({ isTransactionActive: true, query: async (sql: string) => { executedSql.push(sql); return []; } } as never);
  assert.match(executedSql.slice(0, 4).join('\n'), /CREATE TABLE IF NOT EXISTS public\."public_auth_registrations"/);
  assert.match(executedSql.slice(4).join('\n'), /Refusing to drop nonempty public_auth_registrations/);

  assert.equal(AUTH_DOMAIN_EVENT_TYPES.includes('AUTH.REGISTRATION.CREATED'), true);
  assert.deepEqual(EVENT_REGISTRY['AUTH.REGISTRATION.CREATED'], [1]);

  const baseDir = 'src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-locales';
  const enErr = JSON.parse(readFileSync(`${baseDir}/en/public-auth-account-registration-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiErr = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-account-registration-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const enMsg = JSON.parse(readFileSync(`${baseDir}/en/public-auth-account-registration-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiMsg = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-account-registration-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  assert.ok(enErr.AUTH.REGISTRATION_TRANSACTION_FAILED && hiErr.AUTH.REGISTRATION_TRANSACTION_FAILED);
  assert.ok(enMsg.AUTH.REGISTRATION_CREATED && hiMsg.AUTH.REGISTRATION_CREATED);
  assert.equal(PUBLIC_AUTH_REGISTRATION_MOCK_SCENARIOS.FORBIDDEN.statusCode, HttpStatus.FORBIDDEN);

  const ctx = createRegistrationDataSource();
  const controller = new PublicAuthAccountRegistrationCommandController(new PublicAuthAccountRegistrationService(ctx.dataSource));
  const keyHeader = '66666666-6666-4666-8666-666666666666';
  const body = { ownerName: '<b>Aarav</b> Mehta', libraryName: '<script>Takshila</script> Central', email: 'clean@takshila.org', phone: '+91 9876500000', password: 'Password123' };
  const headers1: Record<string, string> = {};
  const headers2: Record<string, string> = {};
  await controller.register(undefined, keyHeader, body, { setHeader: (k, v) => { headers1[k] = v; } });
  await controller.register(undefined, keyHeader, body, { setHeader: (k, v) => { headers2[k] = v; } });
  assert.equal(headers1['X-Cache'], undefined);
  assert.equal(headers2['X-Cache'], 'IDEMPOTENCY_HIT');
  assert.equal(ctx.regsByKey.get(keyHeader)?.owner_name, 'Aarav Mehta');
  assert.equal(ctx.regsByKey.get(keyHeader)?.library_name, 'Takshila Central');

  const conflict = invokeFilter(new PublicAuthRegistrationEmailConflictException());
  assert.equal(conflict.status, HttpStatus.CONFLICT);
  assert.equal(conflict.body.errorCode, 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED');
  assert.equal(conflict.body.messageKey, 'errors.auth_account_registration.emailAlreadyRegistered');

  const validation = invokeFilter(new PublicAuthRegistrationValidationException('bad', { email: ['must be email'] }));
  assert.equal(validation.status, HttpStatus.BAD_REQUEST);
  assert.deepEqual(validation.body.validationErrors, [{ field: 'email', message: 'must be email' }]);

  const redacted = invokeFilter(new HttpException({ message: 'SELECT password_hash FROM secret_table', errorCode: 'RAW PROSE' }, HttpStatus.INTERNAL_SERVER_ERROR));
  assert.equal(redacted.status, HttpStatus.INTERNAL_SERVER_ERROR);
  assert.equal(redacted.body.message, 'Request could not be completed.');
  assert.equal(redacted.body.errorCode, 'SYSTEM.REQUEST.FAILED');
});
