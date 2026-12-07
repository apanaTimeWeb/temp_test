import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';
import { PublicAuthPasswordRecoveryService } from '../../recovery-services/public-auth-password-recovery.service.ts';

test('auth-password-recovery persists OTP only for matched user and returns identical non-leaking response', async () => {
  const insertedOtps: unknown[] = [];
  const dataSource = {
    isInitialized: true,
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        async query(sql: string, params: unknown[] = []) {
          if (sql.includes('FROM public.users')) {
            return params[0] === 'owner@takshila.org'
              ? [{ id: '11111111-1111-1111-1111-111111111111', channel: 'EMAIL' }]
              : [];
          }
          if (sql.includes('INSERT INTO public.password_reset_otps')) {
            insertedOtps.push(params);
            return [];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;

  const service = new PublicAuthPasswordRecoveryService(dataSource);
  const known = await service.requestRecovery({ identity: 'owner@takshila.org' }, 'idem-rec-1');
  const unknown = await service.requestRecovery({ identity: 'nobody@unknown.org' }, 'idem-rec-2');

  assert.equal(known.success, true);
  assert.equal(unknown.success, true);
  assert.equal(known.message, unknown.message);
  assert.equal(insertedOtps.length, 1);
});
