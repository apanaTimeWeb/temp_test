// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_notifications (Rule 100, Rule 111).
// FLOW: TypeORM migration runner -> up() creates admin_notifications -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNotificationCenterCreateTable1796500000006 implements MigrationInterface {
  name = 'AdminCommunicationNotificationCenterCreateTable1796500000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_notifications (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        title varchar(160) NOT NULL,
        message text NOT NULL,
        category varchar(64) NOT NULL DEFAULT 'GENERAL',
        priority varchar(32) NOT NULL DEFAULT 'MEDIUM',
        icon varchar(16),
        action_link varchar(255),
        is_read boolean NOT NULL DEFAULT false,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_notifications PRIMARY KEY (id),
        CONSTRAINT CHK_adm_notif_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_notif_gym_read
      ON public.admin_notifications (library_id, is_read)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_notif_branch
      ON public.admin_notifications (library_id, branch_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_notif_branch`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_notif_gym_read`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_notifications`);
  }
}
