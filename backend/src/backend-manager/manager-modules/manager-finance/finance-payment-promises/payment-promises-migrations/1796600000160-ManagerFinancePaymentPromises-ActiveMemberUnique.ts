// RESPONSIBILITY: Forward TENANT_DB migration enforcing at most one active payment promise per member in a branch.
// FLOW: TypeORM migration runner -> public.manager_payment_promises

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinancePaymentPromisesActiveMemberUnique1796600000160 implements MigrationInterface {
  name = 'ManagerFinancePaymentPromisesActiveMemberUnique1796600000160';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_ptp_active_member"
        ON public.manager_payment_promises (library_id, branch_id, member_id)
       WHERE status IN ('PENDING'::public.manager_payment_promises_status_enum, 'OVERDUE'::public.manager_payment_promises_status_enum) AND deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_mgr_ptp_active_member";`);
  }
}
