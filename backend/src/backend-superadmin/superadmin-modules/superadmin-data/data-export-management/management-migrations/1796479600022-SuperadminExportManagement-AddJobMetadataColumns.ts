// RESPONSIBILITY: Adds scope, branch_id, and metadata JSONB columns to public.superadmin_export_management_jobs.
// FLOW: migration runner -> SuperadminExportManagementAddJobMetadataColumns1796479600022 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminExportManagementAddJobMetadataColumns1796479600022 implements MigrationInterface {
  public readonly name = 'SuperadminExportManagementAddJobMetadataColumns1796479600022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public."superadmin_export_management_jobs"
      ADD COLUMN IF NOT EXISTS "scope" text NOT NULL DEFAULT 'TENANT',
      ADD COLUMN IF NOT EXISTS "branch_id" uuid NULL,
      ADD COLUMN IF NOT EXISTS "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public."superadmin_export_management_jobs"
      DROP COLUMN IF EXISTS "metadata",
      DROP COLUMN IF EXISTS "branch_id",
      DROP COLUMN IF EXISTS "scope"
    `);
  }
}
