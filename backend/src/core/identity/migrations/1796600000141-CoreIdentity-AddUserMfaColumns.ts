// RESPONSIBILITY: Forward reversible migration adding MFA columns to public.users (AD-U05-B01).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> CoreIdentityAddUserMfaColumns1796600000141 -> public.users

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddUserMfaColumns1796600000141 implements MigrationInterface {
  public readonly name = 'CoreIdentityAddUserMfaColumns1796600000141';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.users
        ADD COLUMN IF NOT EXISTS mfa_enabled boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS mfa_secret_encrypted text NULL,
        ADD COLUMN IF NOT EXISTS mfa_enrolled_at timestamptz NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.users
        DROP COLUMN IF EXISTS mfa_enrolled_at,
        DROP COLUMN IF EXISTS mfa_secret_encrypted,
        DROP COLUMN IF EXISTS mfa_enabled
    `);
  }
}
