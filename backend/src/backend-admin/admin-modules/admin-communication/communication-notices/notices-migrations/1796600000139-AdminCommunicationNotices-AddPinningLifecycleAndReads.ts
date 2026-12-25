// RESPONSIBILITY: Forward additive reversible migration adding pinning/lifecycle columns to public.admin_notices and creating public.admin_notice_reads (AD-U31-B25).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminCommunicationNoticesAddPinningLifecycleAndReads1796600000139 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNoticesAddPinningLifecycleAndReads1796600000139 implements MigrationInterface {
  public readonly name = 'AdminCommunicationNoticesAddPinningLifecycleAndReads1796600000139';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS status varchar(24) NOT NULL DEFAULT 'PUBLISHED',
        ADD COLUMN IF NOT EXISTS publish_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS published_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS last_broadcast_at timestamptz NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_notice_reads (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        notice_id uuid NOT NULL,
        user_id uuid NOT NULL,
        read_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_adm_notice_reads" PRIMARY KEY (id),
        CONSTRAINT "FK_adm_notice_reads_notice_id"
          FOREIGN KEY (notice_id) REFERENCES public.admin_notices (id) ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_notice_reads_notice_user"
      ON public.admin_notice_reads (notice_id, user_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_notice_reads_notice_user"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_notice_reads`);
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        DROP COLUMN IF EXISTS last_broadcast_at,
        DROP COLUMN IF EXISTS published_at,
        DROP COLUMN IF EXISTS publish_at,
        DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS is_pinned
    `);
  }
}
