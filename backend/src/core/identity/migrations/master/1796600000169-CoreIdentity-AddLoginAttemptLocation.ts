// RESPONSIBILITY: Additive MASTER_DB migration adding nullable location column to public.user_login_attempts across all portals (Superadmin, Admin, Manager, Public Auth).
// FLOW: MASTER_CORE_MIGRATIONS & MASTER_RUNTIME_MIGRATIONS -> CoreIdentityAddLoginAttemptLocation1796600000169 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Adds optional `location varchar(120)` column to `public.user_login_attempts` (non-destructive, idempotent). */
export class CoreIdentityAddLoginAttemptLocation1796600000169 implements MigrationInterface {
  name = 'CoreIdentityAddLoginAttemptLocation1796600000169';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
            FROM information_schema.tables
           WHERE table_schema = 'public' AND table_name = 'user_login_attempts'
        ) THEN
          ALTER TABLE public.user_login_attempts
            ADD COLUMN IF NOT EXISTS location varchar(120) NULL;
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only additive column migration; retained intentionally to preserve historical login location audit data.
  }
}
