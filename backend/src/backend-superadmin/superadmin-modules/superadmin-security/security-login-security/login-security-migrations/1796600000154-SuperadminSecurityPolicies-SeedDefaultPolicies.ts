// RESPONSIBILITY: Idempotent seed migration inserting default singleton security policies on fresh installs (SA 09).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> superadmin_security_{login,mfa,password}_policy_records

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecurityPoliciesSeedDefaults1796600000154 implements MigrationInterface {
  name = 'SuperadminSecurityPoliciesSeedDefaults1796600000154';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO public.superadmin_security_login_policy_records (
        policy_key, max_failed, lock_duration, session_timeout, force_logout,
        progressive_delay, ip_auto_quarantine, captcha_trigger, single_concurrent_session,
        invite_expiry_hours, reset_token_expiry_mins, suspicious_travel_alert
      ) VALUES (
        'default', 5, 15, 60, false,
        true, true, true, true,
        24, 15, true
      )
      ON CONFLICT (policy_key) DO NOTHING;
    `);

    await queryRunner.query(`
      INSERT INTO public.superadmin_security_mfa_policy_records (
        policy_key, enabled, enforced_for_superadmin, enforced_for_library_admin,
        step_up_auth, allowed_methods, grace_logins
      ) VALUES (
        'default', true, true, false,
        true, '["TOTP","EMAIL_OTP"]'::jsonb, 2
      )
      ON CONFLICT (policy_key) DO NOTHING;
    `);

    await queryRunner.query(`
      INSERT INTO public.superadmin_security_password_policy_records (
        policy_key, upper, symbol, length, expiry,
        require_numbers, require_lowercase, prevent_history_count, hashing_algorithm
      ) VALUES (
        'default', true, true, 12, 90,
        true, true, 5, 'Argon2id'
      )
      ON CONFLICT (policy_key) DO NOTHING;
    `);
  }

  public async down(): Promise<void> {
    // Non-destructive seed migration: preserves operator-edited security policies.
  }
}
