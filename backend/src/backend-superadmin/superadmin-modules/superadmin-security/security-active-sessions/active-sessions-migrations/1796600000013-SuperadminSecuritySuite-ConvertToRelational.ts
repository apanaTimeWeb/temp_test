// RESPONSIBILITY: Schema evolution migrating Batch 4 Superadmin Security tables (active sessions, IP firewall, login policy, MFA policy, password policy, threats) from payload JSONB blobs to typed relational PostgreSQL columns.
// FLOW: TypeORM MigrationRunner -> PostgreSQL superadmin_security_* tables.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecuritySuiteConvertToRelational1796600000013
  implements MigrationInterface
{
  name = 'SuperadminSecuritySuiteConvertToRelational1796600000013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. superadmin_security_active_sessions_records (PK: session_id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_active_sessions_records
        ADD COLUMN IF NOT EXISTS actor_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS ip_address text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS user_agent text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE',
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS location text NULL,
        ADD COLUMN IF NOT EXISTS role text NULL,
        ADD COLUMN IF NOT EXISTS user_label text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_active_sessions_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_active_sessions_records
          SET
            actor_id = COALESCE(NULLIF(payload->>'actorId', ''), actor_id),
            ip_address = COALESCE(NULLIF(payload->>'ipAddress', ''), ip_address),
            user_agent = COALESCE(NULLIF(payload->>'userAgent', ''), user_agent),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at),
            location = COALESCE(NULLIF(payload->>'location', ''), location),
            role = COALESCE(NULLIF(payload->>'role', ''), role),
            user_label = COALESCE(NULLIF(payload->>'user', ''), user_label)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_sec_sessions_status_role
      ON public.superadmin_security_active_sessions_records (status, role)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_active_sessions_records
        DROP COLUMN IF EXISTS payload
    `);

    // 2. superadmin_security_ip_firewall_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_ip_firewall_records
        ADD COLUMN IF NOT EXISTS cidr text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS action text NOT NULL DEFAULT 'BLOCK',
        ADD COLUMN IF NOT EXISTS reason text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_ip_firewall_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_ip_firewall_records
          SET
            cidr = COALESCE(NULLIF(payload->>'cidr', ''), cidr),
            action = COALESCE(NULLIF(payload->>'action', ''), action),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_sec_ip_firewall_action
      ON public.superadmin_security_ip_firewall_records (action)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_ip_firewall_records
        DROP COLUMN IF EXISTS payload
    `);

    // 3. superadmin_security_login_policy_records (PK: policy_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        ADD COLUMN IF NOT EXISTS max_failed integer NOT NULL DEFAULT 5,
        ADD COLUMN IF NOT EXISTS lock_duration integer NOT NULL DEFAULT 15,
        ADD COLUMN IF NOT EXISTS session_timeout integer NOT NULL DEFAULT 30,
        ADD COLUMN IF NOT EXISTS force_logout boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS progressive_delay boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS ip_auto_quarantine boolean NOT NULL DEFAULT true
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        ADD COLUMN IF NOT EXISTS captcha_trigger boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS single_concurrent_session boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS invite_expiry_hours integer NOT NULL DEFAULT 48,
        ADD COLUMN IF NOT EXISTS reset_token_expiry_mins integer NOT NULL DEFAULT 30,
        ADD COLUMN IF NOT EXISTS suspicious_travel_alert boolean NOT NULL DEFAULT true
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        ADD COLUMN IF NOT EXISTS account_id text NULL,
        ADD COLUMN IF NOT EXISTS email text NULL,
        ADD COLUMN IF NOT EXISTS role text NULL,
        ADD COLUMN IF NOT EXISTS failed_count integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS locked_at text NULL,
        ADD COLUMN IF NOT EXISTS ip text NULL,
        ADD COLUMN IF NOT EXISTS reason text NULL,
        ADD COLUMN IF NOT EXISTS recovery_sent_at text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_login_policy_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_login_policy_records
          SET
            max_failed = COALESCE(NULLIF(payload->>'maxFailed', '')::integer, max_failed),
            lock_duration = COALESCE(NULLIF(payload->>'lockDuration', '')::integer, lock_duration),
            session_timeout = COALESCE(NULLIF(payload->>'sessionTimeout', '')::integer, session_timeout),
            force_logout = COALESCE((payload->>'forceLogout')::boolean, force_logout),
            progressive_delay = COALESCE((payload->>'progressiveDelay')::boolean, progressive_delay),
            ip_auto_quarantine = COALESCE((payload->>'ipAutoQuarantine')::boolean, ip_auto_quarantine),
            captcha_trigger = COALESCE((payload->>'captchaTrigger')::boolean, captcha_trigger),
            single_concurrent_session = COALESCE((payload->>'singleConcurrentSession')::boolean, single_concurrent_session),
            invite_expiry_hours = COALESCE(NULLIF(payload->>'inviteExpiryHours', '')::integer, invite_expiry_hours),
            reset_token_expiry_mins = COALESCE(NULLIF(payload->>'resetTokenExpiryMins', '')::integer, reset_token_expiry_mins),
            suspicious_travel_alert = COALESCE((payload->>'suspiciousTravelAlert')::boolean, suspicious_travel_alert),
            account_id = COALESCE(NULLIF(payload->>'id', ''), account_id),
            email = COALESCE(NULLIF(payload->>'email', ''), email),
            role = COALESCE(NULLIF(payload->>'role', ''), role),
            failed_count = COALESCE(NULLIF(payload->>'failedCount', '')::integer, failed_count),
            locked_at = COALESCE(NULLIF(payload->>'lockedAt', ''), locked_at),
            ip = COALESCE(NULLIF(payload->>'ip', ''), ip),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            recovery_sent_at = COALESCE(NULLIF(payload->>'recoverySentAt', ''), recovery_sent_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        DROP COLUMN IF EXISTS payload
    `);

    // 4. superadmin_security_mfa_policy_records (PK: policy_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS enforced_for_superadmin boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS enforced_for_library_admin boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS step_up_auth boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS allowed_methods jsonb NOT NULL DEFAULT '["TOTP"]'::jsonb,
        ADD COLUMN IF NOT EXISTS grace_logins integer NOT NULL DEFAULT 3
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        ADD COLUMN IF NOT EXISTS recovery_codes jsonb NULL,
        ADD COLUMN IF NOT EXISTS generated_at text NULL,
        ADD COLUMN IF NOT EXISTS enrollment_id text NULL,
        ADD COLUMN IF NOT EXISTS name text NULL,
        ADD COLUMN IF NOT EXISTS email text NULL,
        ADD COLUMN IF NOT EXISTS role text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        ADD COLUMN IF NOT EXISTS mfa_enabled boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS method text NULL,
        ADD COLUMN IF NOT EXISTS enrolled_at text NULL,
        ADD COLUMN IF NOT EXISTS last_verified text NULL,
        ADD COLUMN IF NOT EXISTS status text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_mfa_policy_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_mfa_policy_records
          SET
            enabled = COALESCE((payload->>'enabled')::boolean, enabled),
            enforced_for_superadmin = COALESCE((payload->>'enforcedForSuperadmin')::boolean, enforced_for_superadmin),
            enforced_for_library_admin = COALESCE((payload->>'enforcedForLibraryAdmin')::boolean, enforced_for_library_admin),
            step_up_auth = COALESCE((payload->>'stepUpAuth')::boolean, step_up_auth),
            allowed_methods = CASE WHEN jsonb_typeof(payload->'allowedMethods') = 'array' THEN payload->'allowedMethods' ELSE allowed_methods END,
            grace_logins = COALESCE(NULLIF(payload->>'graceLogins', '')::integer, grace_logins),
            recovery_codes = CASE WHEN jsonb_typeof(payload->'codes') = 'array' THEN payload->'codes' ELSE recovery_codes END,
            generated_at = COALESCE(NULLIF(payload->>'generatedAt', ''), generated_at),
            enrollment_id = COALESCE(NULLIF(payload->>'id', ''), enrollment_id),
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            email = COALESCE(NULLIF(payload->>'email', ''), email),
            role = COALESCE(NULLIF(payload->>'role', ''), role),
            mfa_enabled = COALESCE((payload->>'mfaEnabled')::boolean, mfa_enabled),
            method = COALESCE(NULLIF(payload->>'method', ''), method),
            enrolled_at = COALESCE(NULLIF(payload->>'enrolledAt', ''), enrolled_at),
            last_verified = COALESCE(NULLIF(payload->>'lastVerified', ''), last_verified),
            status = COALESCE(NULLIF(payload->>'status', ''), status)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        DROP COLUMN IF EXISTS payload
    `);

    // 5. superadmin_security_password_policy_records (PK: policy_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_password_policy_records
        ADD COLUMN IF NOT EXISTS upper boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS symbol boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS length integer NOT NULL DEFAULT 10,
        ADD COLUMN IF NOT EXISTS expiry integer NOT NULL DEFAULT 90,
        ADD COLUMN IF NOT EXISTS require_numbers boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS require_lowercase boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS prevent_history_count integer NOT NULL DEFAULT 5,
        ADD COLUMN IF NOT EXISTS hashing_algorithm text NOT NULL DEFAULT 'Argon2id'
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_password_policy_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_password_policy_records
          SET
            upper = COALESCE((payload->>'upper')::boolean, upper),
            symbol = COALESCE((payload->>'symbol')::boolean, symbol),
            length = COALESCE(NULLIF(payload->>'length', '')::integer, length),
            expiry = COALESCE(NULLIF(payload->>'expiry', '')::integer, expiry),
            require_numbers = COALESCE((payload->>'requireNumbers')::boolean, require_numbers),
            require_lowercase = COALESCE((payload->>'requireLowercase')::boolean, require_lowercase),
            prevent_history_count = COALESCE(NULLIF(payload->>'preventHistoryCount', '')::integer, prevent_history_count),
            hashing_algorithm = COALESCE(NULLIF(payload->>'hashingAlgorithm', ''), hashing_algorithm)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_password_policy_records
        DROP COLUMN IF EXISTS payload
    `);

    // 6. superadmin_security_threats_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_threats_records
        ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'MEDIUM',
        ADD COLUMN IF NOT EXISTS source_ip text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'OPEN',
        ADD COLUMN IF NOT EXISTS detected_at text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS target_email text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_threats_records
        ADD COLUMN IF NOT EXISTS reason text NULL,
        ADD COLUMN IF NOT EXISTS mitigated_at text NULL,
        ADD COLUMN IF NOT EXISTS mitigated_by text NULL,
        ADD COLUMN IF NOT EXISTS title text NULL,
        ADD COLUMN IF NOT EXISTS location text NULL,
        ADD COLUMN IF NOT EXISTS target_user text NULL,
        ADD COLUMN IF NOT EXISTS action_taken text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_security_threats_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_threats_records
          SET
            severity = COALESCE(NULLIF(payload->>'severity', ''), severity),
            source_ip = COALESCE(NULLIF(payload->>'sourceIp', ''), NULLIF(payload->>'originIp', ''), source_ip),
            description = COALESCE(NULLIF(payload->>'description', ''), description),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            detected_at = COALESCE(NULLIF(payload->>'detectedAt', ''), detected_at),
            target_email = COALESCE(NULLIF(payload->>'targetEmail', ''), target_email),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            mitigated_at = COALESCE(NULLIF(payload->>'mitigatedAt', ''), mitigated_at),
            mitigated_by = COALESCE(NULLIF(payload->>'mitigatedBy', ''), mitigated_by),
            title = COALESCE(NULLIF(payload->>'title', ''), NULLIF(payload->>'event', ''), NULLIF(payload->>'type', ''), title),
            location = COALESCE(NULLIF(payload->>'location', ''), location),
            target_user = COALESCE(NULLIF(payload->>'targetUser', ''), NULLIF(payload->>'actorId', ''), target_user),
            action_taken = COALESCE(NULLIF(payload->>'actionTaken', ''), action_taken)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_sec_threats_severity_status
      ON public.superadmin_security_threats_records (severity, status)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_threats_records
        DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_threats_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_threats_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'severity', severity, 'sourceIp', source_ip, 'description', description,
        'status', status, 'detectedAt', detected_at, 'targetEmail', target_email, 'reason', reason,
        'mitigatedAt', mitigated_at, 'mitigatedBy', mitigated_by, 'title', title,
        'location', location, 'targetUser', target_user, 'actionTaken', action_taken
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_sec_threats_severity_status`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_threats_records
        DROP COLUMN IF EXISTS action_taken, DROP COLUMN IF EXISTS target_user, DROP COLUMN IF EXISTS location,
        DROP COLUMN IF EXISTS title, DROP COLUMN IF EXISTS mitigated_by, DROP COLUMN IF EXISTS mitigated_at,
        DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS target_email, DROP COLUMN IF EXISTS detected_at,
        DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS description, DROP COLUMN IF EXISTS source_ip, DROP COLUMN IF EXISTS severity
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_password_policy_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_password_policy_records
      SET payload = jsonb_build_object(
        'upper', upper, 'symbol', symbol, 'length', length, 'expiry', expiry,
        'requireNumbers', require_numbers, 'requireLowercase', require_lowercase,
        'preventHistoryCount', prevent_history_count, 'hashingAlgorithm', hashing_algorithm,
        'updatedAt', updated_at
      )
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_password_policy_records
        DROP COLUMN IF EXISTS hashing_algorithm, DROP COLUMN IF EXISTS prevent_history_count,
        DROP COLUMN IF EXISTS require_lowercase, DROP COLUMN IF EXISTS require_numbers,
        DROP COLUMN IF EXISTS expiry, DROP COLUMN IF EXISTS length, DROP COLUMN IF EXISTS symbol, DROP COLUMN IF EXISTS upper
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_mfa_policy_records
      SET payload = CASE
        WHEN policy_key = 'recovery-codes' THEN jsonb_strip_nulls(jsonb_build_object('codes', recovery_codes, 'generatedAt', generated_at))
        WHEN policy_key LIKE 'enrollment:%' THEN jsonb_strip_nulls(jsonb_build_object(
          'id', enrollment_id, 'name', name, 'email', email, 'role', role,
          'mfaEnabled', mfa_enabled, 'method', method, 'enrolledAt', enrolled_at,
          'lastVerified', last_verified, 'status', status
        ))
        ELSE jsonb_build_object(
          'enabled', enabled, 'enforcedForSuperadmin', enforced_for_superadmin,
          'enforcedForLibraryAdmin', enforced_for_library_admin, 'stepUpAuth', step_up_auth,
          'allowedMethods', allowed_methods, 'graceLogins', grace_logins, 'updatedAt', updated_at
        )
      END
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_mfa_policy_records
        DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS last_verified, DROP COLUMN IF EXISTS enrolled_at,
        DROP COLUMN IF EXISTS method, DROP COLUMN IF EXISTS mfa_enabled, DROP COLUMN IF EXISTS role,
        DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS enrollment_id,
        DROP COLUMN IF EXISTS generated_at, DROP COLUMN IF EXISTS recovery_codes, DROP COLUMN IF EXISTS grace_logins,
        DROP COLUMN IF EXISTS allowed_methods, DROP COLUMN IF EXISTS step_up_auth,
        DROP COLUMN IF EXISTS enforced_for_library_admin, DROP COLUMN IF EXISTS enforced_for_superadmin, DROP COLUMN IF EXISTS enabled
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_login_policy_records
      SET payload = CASE
        WHEN policy_key LIKE 'locked:%' THEN jsonb_strip_nulls(jsonb_build_object(
          'id', account_id, 'email', email, 'role', role, 'failedCount', failed_count,
          'lockedAt', locked_at, 'ip', ip, 'reason', reason, 'recoverySentAt', recovery_sent_at
        ))
        ELSE jsonb_build_object(
          'maxFailed', max_failed, 'lockDuration', lock_duration, 'sessionTimeout', session_timeout,
          'forceLogout', force_logout, 'progressiveDelay', progressive_delay, 'ipAutoQuarantine', ip_auto_quarantine,
          'captchaTrigger', captcha_trigger, 'singleConcurrentSession', single_concurrent_session,
          'inviteExpiryHours', invite_expiry_hours, 'resetTokenExpiryMins', reset_token_expiry_mins,
          'suspiciousTravelAlert', suspicious_travel_alert, 'updatedAt', updated_at
        )
      END
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_login_policy_records
        DROP COLUMN IF EXISTS recovery_sent_at, DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS ip,
        DROP COLUMN IF EXISTS locked_at, DROP COLUMN IF EXISTS failed_count, DROP COLUMN IF EXISTS role,
        DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS account_id, DROP COLUMN IF EXISTS suspicious_travel_alert,
        DROP COLUMN IF EXISTS reset_token_expiry_mins, DROP COLUMN IF EXISTS invite_expiry_hours,
        DROP COLUMN IF EXISTS single_concurrent_session, DROP COLUMN IF EXISTS captcha_trigger,
        DROP COLUMN IF EXISTS ip_auto_quarantine, DROP COLUMN IF EXISTS progressive_delay, DROP COLUMN IF EXISTS force_logout,
        DROP COLUMN IF EXISTS session_timeout, DROP COLUMN IF EXISTS lock_duration, DROP COLUMN IF EXISTS max_failed
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_ip_firewall_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_ip_firewall_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'cidr', cidr, 'action', action, 'reason', reason, 'createdAt', created_at
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_sec_ip_firewall_action`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_ip_firewall_records
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS action, DROP COLUMN IF EXISTS cidr
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_active_sessions_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_active_sessions_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'sessionId', session_id, 'actorId', actor_id, 'ipAddress', ip_address,
        'userAgent', user_agent, 'status', status, 'createdAt', created_at,
        'location', location, 'role', role, 'user', user_label
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_sec_sessions_status_role`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_active_sessions_records
        DROP COLUMN IF EXISTS user_label, DROP COLUMN IF EXISTS role, DROP COLUMN IF EXISTS location,
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS user_agent,
        DROP COLUMN IF EXISTS ip_address, DROP COLUMN IF EXISTS actor_id
    `);
  }
}
