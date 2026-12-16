// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for password_reset_otps.
// FLOW: migration runner -> PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 implements MigrationInterface {
  public readonly name = 'PublicAuthPasswordRecoveryCreateOtpsTable1796600000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS public."password_reset_otps" (\n' +
        '  "id" uuid NOT NULL,\n' +
        '  "user_id" uuid NOT NULL,\n' +
        '  "identity_channel" text NOT NULL,\n' +
        '  "otp_digest" text NOT NULL,\n' +
        '  "attempt_count" integer NOT NULL DEFAULT 0,\n' +
        '  "max_attempts" integer NOT NULL,\n' +
        '  "expires_at" timestamptz NOT NULL,\n' +
        '  "consumed_at" timestamptz,\n' +
        '  "revoked_at" timestamptz,\n' +
        '  "idempotency_key_digest" text,\n' +
        '  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n' +
        '  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n' +
        '  "deleted_at" timestamptz,\n' +
        '  CONSTRAINT "PK_password_reset_otps" PRIMARY KEY ("id"),\n' +
        '  CONSTRAINT "CHK_password_reset_otps_attempts" CHECK (attempt_count >= 0 AND max_attempts > 0),\n' +
        '  CONSTRAINT "CHK_password_reset_otps_channel" CHECK (identity_channel IN (\'EMAIL\',\'PHONE\')),\n' +
        '  CONSTRAINT "FK_password_reset_otps_users_user_id" FOREIGN KEY ("user_id") REFERENCES public."users" ("id") ON DELETE RESTRICT\n' +
        ')',
    );
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_password_reset_otps_user_id" ON public."password_reset_otps" ("user_id")');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_password_reset_otps_active_digest" ON public."password_reset_otps" ("otp_digest") WHERE consumed_at IS NULL AND revoked_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query('LOCK TABLE public."password_reset_otps" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"password_reset_otps\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty password_reset_otps; approved recovery required'; END IF; END $$");
    await queryRunner.query('DROP TABLE public."password_reset_otps"');
  }
}
