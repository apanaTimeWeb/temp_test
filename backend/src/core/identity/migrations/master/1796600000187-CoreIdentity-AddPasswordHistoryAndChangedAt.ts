// RESPONSIBILITY: Forward-only migration adding users.password_changed_at and public.user_password_history table for password expiry & reuse checks (Gap #13).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddPasswordHistoryAndChangedAt1796600000187 implements MigrationInterface {
  name = 'CoreIdentityAddPasswordHistoryAndChangedAt1796600000187';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.users
        ADD COLUMN IF NOT EXISTS password_changed_at timestamptz
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.user_password_history (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        password_hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_user_password_history PRIMARY KEY (id)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_user_password_history_user_created
        ON public.user_password_history (user_id, created_at DESC)
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve security credential history).
  }
}
