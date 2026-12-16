// RESPONSIBILITY: TENANT_DB migration creating manager_member_subscriptions with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_member_subscriptions

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceSubscriptionsCreateTable1796600000023 implements MigrationInterface {
  name = 'ManagerFinanceSubscriptionsCreateTable1796600000023';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_member_subscriptions (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        plan_id uuid NULL,
        shift_id uuid NULL,
        start_date date NOT NULL,
        end_date date NOT NULL,
        base_amount_minor bigint NOT NULL,
        discount_minor bigint NOT NULL DEFAULT 0,
        total_amount_minor bigint NOT NULL,
        paid_amount_minor bigint NOT NULL DEFAULT 0,
        due_amount_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        status varchar(32) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_sub" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_sub_amts_nonneg" CHECK (base_amount_minor >= 0 AND discount_minor >= 0 AND total_amount_minor >= 0 AND paid_amount_minor >= 0 AND due_amount_minor >= 0),
        CONSTRAINT "CHK_mgr_sub_status" CHECK (status IN ('ACTIVE', 'EXPIRED', 'SUSPENDED', 'CANCELLED'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_sub_gym_br_status"
      ON public.manager_member_subscriptions (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_sub_member"
      ON public.manager_member_subscriptions (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_sub_member";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_sub_gym_br_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_member_subscriptions;`);
  }
}
