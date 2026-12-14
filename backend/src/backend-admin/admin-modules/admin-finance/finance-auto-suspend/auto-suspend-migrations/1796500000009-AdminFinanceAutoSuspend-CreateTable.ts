// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_auto_suspend_rules (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_auto_suspend_rules -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceAutoSuspendCreateTable1796500000009 implements MigrationInterface {
  name = 'AdminFinanceAutoSuspendCreateTable1796500000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_auto_suspend_rules (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        enabled boolean NOT NULL DEFAULT false,
        overdue_grace_days integer NOT NULL DEFAULT 7,
        max_consecutive_absent_days integer NOT NULL DEFAULT 14,
        release_seat_on_suspend boolean NOT NULL DEFAULT false,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_auto_susp_rules PRIMARY KEY (id),
        CONSTRAINT CHK_adm_auto_susp_days CHECK (overdue_grace_days >= 0 AND max_consecutive_absent_days >= 1)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS UQ_adm_auto_susp_gym_branch
      ON public.admin_auto_suspend_rules (library_id, branch_id)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.UQ_adm_auto_susp_gym_branch`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_auto_suspend_rules`);
  }
}
