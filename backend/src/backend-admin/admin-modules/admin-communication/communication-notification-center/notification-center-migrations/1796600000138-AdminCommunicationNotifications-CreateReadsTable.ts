// RESPONSIBILITY: Forward additive reversible migration creating public.admin_notification_reads for per-user read/dismiss state (AD-U33-B01).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminCommunicationNotificationsCreateReadsTable1796600000138 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNotificationsCreateReadsTable1796600000138 implements MigrationInterface {
  public readonly name = 'AdminCommunicationNotificationsCreateReadsTable1796600000138';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_notification_reads (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        notification_id uuid NOT NULL,
        user_id uuid NOT NULL,
        is_read boolean NOT NULL DEFAULT false,
        read_at timestamptz NULL,
        dismissed_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_adm_notif_reads" PRIMARY KEY (id),
        CONSTRAINT "FK_adm_notif_reads_notif_id"
          FOREIGN KEY (notification_id) REFERENCES public.admin_notifications (id) ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_notif_reads_notif_user"
      ON public.admin_notification_reads (notification_id, user_id)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_notif_reads_lib_user"
      ON public.admin_notification_reads (library_id, user_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_notif_reads_lib_user"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_notif_reads_notif_user"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_notification_reads`);
  }
}
