// RESPONSIBILITY: Guarded migration creating superadmin_system_health_overview_records for runtime flags and deployment state.
// FLOW: TypeORM migration runner -> public.superadmin_system_health_overview_records

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSystemHealthOverviewCreateStateTable1796478000008
  implements MigrationInterface
{
  public readonly name = 'SuperadminSystemHealthOverviewCreateStateTable1796478000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('SuperadminSystemHealthOverview migration requires active transaction');
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_system_health_overview_records (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_system_health_overview_records_updated"
      ON public.superadmin_system_health_overview_records (updated_at DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('SuperadminSystemHealthOverview rollback requires active transaction');
    }
    await queryRunner.query(
      'DROP INDEX IF EXISTS public."IDX_system_health_overview_records_updated"',
    );
    await queryRunner.query(
      'DROP TABLE IF EXISTS public.superadmin_system_health_overview_records',
    );
  }
}
