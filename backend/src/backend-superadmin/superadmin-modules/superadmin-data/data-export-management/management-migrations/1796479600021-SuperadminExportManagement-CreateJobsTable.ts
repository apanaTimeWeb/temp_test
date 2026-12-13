// RESPONSIBILITY: Creates MASTER_DB table superadmin_export_management_jobs used by SuperadminExportManagementStoreRepository.
// FLOW: migration runner -> SuperadminExportManagementCreateJobsTable1796479600021 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminExportManagementCreateJobsTable1796479600021 implements MigrationInterface {
  public readonly name = 'SuperadminExportManagementCreateJobsTable1796479600021';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_export_management_jobs" (
        "id" uuid PRIMARY KEY,
        "dataset" text NOT NULL,
        "format" text NOT NULL,
        "status" text NOT NULL,
        "library_id" uuid,
        "requested_by" text,
        "reason" text,
        "artifact_ref" text,
        "sha256_checksum" text,
        "size_bytes" bigint,
        "created_at" timestamptz NOT NULL DEFAULT NOW(),
        "updated_at" timestamptz NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_export_jobs_status_created"
      ON public."superadmin_export_management_jobs" ("status", "created_at" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_export_jobs_status_created"');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_export_management_jobs"');
  }
}
