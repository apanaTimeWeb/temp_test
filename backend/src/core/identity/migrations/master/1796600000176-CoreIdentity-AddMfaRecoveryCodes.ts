// RESPONSIBILITY: Forward additive migration adding hashed MFA recovery codes column to public.users (SEC-01).
// FLOW: TypeORM migration runner -> up() adds nullable mfa_recovery_codes_hashes jsonb column

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddMfaRecoveryCodes1796600000176 implements MigrationInterface {
  name = 'CoreIdentityAddMfaRecoveryCodes1796600000176';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.users
        ADD COLUMN IF NOT EXISTS mfa_recovery_codes_hashes jsonb NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.users
        DROP COLUMN IF EXISTS mfa_recovery_codes_hashes
    `);
  }
}
