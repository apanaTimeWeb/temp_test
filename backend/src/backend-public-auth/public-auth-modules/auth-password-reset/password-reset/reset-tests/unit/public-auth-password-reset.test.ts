import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import type { DataSource } from 'typeorm';
import {
  PublicAuthPasswordResetDatabaseUnavailableException,
  PublicAuthPasswordResetOtpInvalidException,
  PublicAuthPasswordResetValidationException,
} from '../../reset-exceptions/public-auth-password-reset.exceptions.ts';
import { PublicAuthPasswordResetService } from '../../reset-services/public-auth-password-reset.service.ts';

test('auth-password-reset consumes OTP, updates user password, and revokes sessions via repositories & DataSource', async () => {
  const expectedDigest = createHash('sha256').update('482910').digest('hex');
  let consumed = false;
  let passwordUpdated = false;
  let sessionsRevoked = false;

  const dataSource = {
    isInitialized: true,
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        async query(sql: string, params: unknown[] = []) {
          if (sql.includes('FROM public.password_reset_otps')) {
            if (!consumed && params[0] === expectedDigest) {
              return [{ id: '33333333-3333-3333-3333-333333333333', user_id: '11111111-1111-1111-1111-111111111111', attempt_count: 0, max_attempts: 5 }];
            }
            return [];
          }
          if (sql.includes('UPDATE public.password_reset_otps')) {
            consumed = true;
            return [{ id: '33333333-3333-3333-3333-333333333333' }];
          }
          if (sql.includes('UPDATE public.users')) {
            passwordUpdated = true;
            return [];
          }
          if (sql.includes('UPDATE public.user_sessions')) {
            sessionsRevoked = true;
            return [];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;

  const service = new PublicAuthPasswordResetService(dataSource);
  const ok = await service.resetPassword({ otp: '482910', newPassword: 'NewPassword1' }, 'idem-reset-1');
  assert.equal(ok.success, true);
  assert.ok(ok.requestId.length > 0);
  assert.equal(ok.data.sessionsRevoked, true);
  assert.equal(passwordUpdated, true);
  assert.equal(sessionsRevoked, true);

  await assert.rejects(
    () => service.resetPassword({ otp: '482910', newPassword: 'NewPassword2' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetOtpInvalidException,
  );
  await assert.rejects(
    () => service.resetPassword({ otp: '12345', newPassword: 'weak' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetValidationException,
  );

  const unconfigured = new PublicAuthPasswordResetService();
  await assert.rejects(
    () => unconfigured.resetPassword({ otp: '482910', newPassword: 'NewPassword1' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetDatabaseUnavailableException,
  );
});
