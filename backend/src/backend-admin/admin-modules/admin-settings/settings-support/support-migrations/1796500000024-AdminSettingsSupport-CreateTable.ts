// RESPONSIBILITY: Initial MASTER_DB migration creating public.admin_support_tickets table and baseline indexes.
// FLOW: run-master-migrations -> AdminSettingsSupportCreateTable1796500000024 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsSupportCreateTable1796500000024 implements MigrationInterface {
  name = 'AdminSettingsSupportCreateTable1796500000024';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_support_tickets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        superadmin_ticket_id uuid NULL,
        ticket_code varchar(32) NULL,
        category varchar(64) NOT NULL DEFAULT 'GENERAL',
        subject varchar(180) NOT NULL,
        description text NOT NULL,
        replies_count integer NOT NULL DEFAULT 0,
        priority varchar(16) NOT NULL DEFAULT 'MEDIUM',
        status varchar(16) NOT NULL DEFAULT 'OPEN',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_sup_tkt_priority" CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
        CONSTRAINT "CHK_adm_sup_tkt_status" CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_sup_tkt_gym_status"
      ON public.admin_support_tickets (library_id, status)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_sup_tkt_sa_id"
      ON public.admin_support_tickets (superadmin_ticket_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_sup_tkt_sa_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_sup_tkt_gym_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_support_tickets`);
  }
}
