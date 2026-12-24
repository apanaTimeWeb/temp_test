// RESPONSIBILITY: Forward migration updating CHK_restore_operations_status to allow VERIFIED_READY persisted by restore safety gate (Rule 39A/39B).
// FLOW: migration runner -> SuperadminRestoreOperationsAllowVerifiedReadyStatus1796600000088 -> public.superadmin_restore_operations_records

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminRestoreOperationsAllowVerifiedReadyStatus1796600000088
  implements MigrationInterface
{
  name = 'SuperadminRestoreOperationsAllowVerifiedReadyStatus1796600000088';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_restore_operations_records
        DROP CONSTRAINT IF EXISTS "CHK_restore_operations_status"
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_restore_operations_records
        ADD CONSTRAINT "CHK_restore_operations_status"
        CHECK (status IN ('PENDING_VERIFICATION', 'VERIFIED_READY', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED'))
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_restore_operations_records
        DROP CONSTRAINT IF EXISTS "CHK_restore_operations_status"
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_restore_operations_records
        ADD CONSTRAINT "CHK_restore_operations_status"
        CHECK (status IN ('PENDING_VERIFICATION', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED'))
    `);
  }
}
