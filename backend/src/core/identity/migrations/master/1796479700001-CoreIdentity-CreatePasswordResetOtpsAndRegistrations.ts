// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration creating password_reset_otps, public_auth_registrations, and active phone index.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001
  implements MigrationInterface
{
  public readonly name = 'CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "password_reset_otps" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "user_id" uuid NOT NULL,
        "identity_channel" text NOT NULL,
        "otp_digest" text NOT NULL,
        "attempt_count" int NOT NULL DEFAULT 0,
        "max_attempts" int NOT NULL DEFAULT 5,
        "expires_at" timestamptz NOT NULL,
        "consumed_at" timestamptz,
        "revoked_at" timestamptz,
        "requested_ip" inet,
        "idempotency_key_digest" text,
        CONSTRAINT "PK_password_reset_otps_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_password_reset_otps_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_password_reset_otps_channel" CHECK (identity_channel IN ('EMAIL','PHONE')),
        CONSTRAINT "CHK_password_reset_otps_attempts" CHECK (attempt_count >= 0 AND max_attempts > 0 AND attempt_count <= max_attempts),
        CONSTRAINT "CHK_password_reset_otps_expiry" CHECK (expires_at > created_at),
        CONSTRAINT "CHK_password_reset_otps_consumed_window" CHECK (consumed_at IS NULL OR (consumed_at >= created_at AND consumed_at <= expires_at)),
        CONSTRAINT "CHK_password_reset_otps_revoked_window" CHECK (revoked_at IS NULL OR revoked_at >= created_at),
        CONSTRAINT "CHK_password_reset_otps_state_mutex" CHECK (NOT (consumed_at IS NOT NULL AND revoked_at IS NOT NULL))
      )
    `);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_password_reset_otps_user_id" ON "password_reset_otps" ("user_id")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_password_reset_otps_expires_at" ON "password_reset_otps" ("expires_at")');
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "UQ_password_reset_otps_active_digest" ON "password_reset_otps" ("otp_digest") WHERE consumed_at IS NULL AND revoked_at IS NULL');

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "public_auth_registrations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        "owner_name" text NOT NULL,
        "library_name" text NOT NULL,
        "email" text NOT NULL,
        "phone" text NOT NULL,
        "status" text NOT NULL DEFAULT 'PENDING_WIZARD',
        "idempotency_key" text NOT NULL,
        "user_id" uuid,
        "library_id" uuid,
        "revision" int NOT NULL DEFAULT 0,
        CONSTRAINT "PK_public_auth_registrations_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_public_auth_registrations_idempotency_key" UNIQUE ("idempotency_key"),
        CONSTRAINT "FK_public_auth_registrations_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_public_auth_registrations_libraries_library_id" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_public_auth_registrations_owner_len" CHECK (length(btrim(owner_name)) >= 2),
        CONSTRAINT "CHK_public_auth_registrations_library_len" CHECK (length(btrim(library_name)) >= 2),
        CONSTRAINT "CHK_public_auth_registrations_email_len" CHECK (length(btrim(email)) > 0),
        CONSTRAINT "CHK_public_auth_registrations_phone_format" CHECK (phone ~ '^\\+91\\s?[0-9]{10}$'),
        CONSTRAINT "CHK_public_auth_registrations_status" CHECK (status IN ('PENDING_WIZARD','COMPLETED','EXPIRED','REJECTED')),
        CONSTRAINT "CHK_public_auth_registrations_revision" CHECK (revision >= 0)
      )
    `);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_user_id" ON "public_auth_registrations" ("user_id")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_library_id" ON "public_auth_registrations" ("library_id")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_status" ON "public_auth_registrations" ("status")');
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "UQ_public_auth_registrations_active_email" ON "public_auth_registrations" ("email") WHERE deleted_at IS NULL AND status IN (\'PENDING_WIZARD\',\'COMPLETED\')');

    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "UQ_users_phone_active" ON "users" ("phone") WHERE phone IS NOT NULL AND deleted_at IS NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query('LOCK TABLE "password_reset_otps", "public_auth_registrations" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM "password_reset_otps" LIMIT 1) OR EXISTS (SELECT 1 FROM "public_auth_registrations" LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated public_auth identity tables; approved recovery required\'; END IF; END $$',
    );
    await queryRunner.query('DROP INDEX IF EXISTS "UQ_users_phone_active"');
    await queryRunner.query('DROP TABLE IF EXISTS "public_auth_registrations"');
    await queryRunner.query('DROP TABLE IF EXISTS "password_reset_otps"');
  }
}
