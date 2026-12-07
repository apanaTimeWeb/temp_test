import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001 } from '../migrations/master/1796479700001-CoreIdentity-CreatePasswordResetOtpsAndRegistrations.ts';

test('public_auth core identity migration requires active transaction in up and down', async () => {
  const migration = new CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001();
  await assert.rejects(
    () => migration.up({ isTransactionActive: false, query: async () => [] } as never),
    /requires transaction/,
  );
  await assert.rejects(
    () => migration.down({ isTransactionActive: false, query: async () => [] } as never),
    /requires transaction/,
  );
});

test('public_auth core identity migration DDL and entities agree on named constraints and FKs', () => {
  const otpEntity = readFileSync(
    new URL('../repositories/core-password-reset-otps.entity.ts', import.meta.url),
    'utf8',
  );
  const regEntity = readFileSync(
    new URL('../repositories/core-public-auth-registrations.entity.ts', import.meta.url),
    'utf8',
  );
  const migrationSql = readFileSync(
    new URL(
      '../migrations/master/1796479700001-CoreIdentity-CreatePasswordResetOtpsAndRegistrations.ts',
      import.meta.url,
    ),
    'utf8',
  );

  for (const name of [
    'FK_password_reset_otps_users_user_id',
    'CHK_password_reset_otps_channel',
    'CHK_password_reset_otps_attempts',
    'CHK_password_reset_otps_expiry',
    'CHK_password_reset_otps_consumed_window',
    'CHK_password_reset_otps_state_mutex',
    'UQ_password_reset_otps_active_digest',
  ]) {
    assert.ok(otpEntity.includes(name), `OTP entity missing ${name}`);
    assert.ok(migrationSql.includes(name), `Migration missing ${name}`);
  }

  for (const name of [
    'UQ_public_auth_registrations_idempotency_key',
    'FK_public_auth_registrations_users_user_id',
    'FK_public_auth_registrations_libraries_library_id',
    'CHK_public_auth_registrations_phone_format',
    'CHK_public_auth_registrations_status',
    'UQ_public_auth_registrations_active_email',
  ]) {
    assert.ok(regEntity.includes(name), `Registration entity missing ${name}`);
    assert.ok(migrationSql.includes(name), `Migration missing ${name}`);
  }
});
