// RESPONSIBILITY: TENANT_DB migration creating manager_fines with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_fines

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceFinesPaymentsCreateTable1796600000021 implements MigrationInterface {
  name = 'ManagerFinanceFinesPaymentsCreateTable1796600000021';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_fines (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        payment_id uuid NULL,
        fine_type varchar(32) NOT NULL DEFAULT 'LATE_FEE',
        amount_minor bigint NOT NULL,
        waived_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        days_overdue integer NOT NULL DEFAULT 0,
        due_date date NOT NULL,
        waive_reason varchar(255) NULL,
        status varchar(32) NOT NULL DEFAULT 'PENDING',
        paid_at timestamptz NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_fines" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_fines_amt_nonneg" CHECK (amount_minor >= 0 AND waived_minor >= 0),
        CONSTRAINT "CHK_mgr_fines_type" CHECK (fine_type IN ('LATE_FEE', 'LOST_KEY', 'DISCIPLINE', 'DAMAGE')),
        CONSTRAINT "CHK_mgr_fines_status" CHECK (status IN ('PENDING', 'PARTIAL', 'PAID', 'WAIVED', 'OVERDUE'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_fines_gym_br_status"
      ON public.manager_fines (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_fines_member"
      ON public.manager_fines (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_fines_member";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_fines_gym_br_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_fines;`);
  }
}
