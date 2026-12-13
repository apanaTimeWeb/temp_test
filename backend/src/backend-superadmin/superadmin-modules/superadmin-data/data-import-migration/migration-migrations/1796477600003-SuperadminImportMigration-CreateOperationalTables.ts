// RESPONSIBILITY: TypeORM migration creating operational import-migration tables (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminImportMigrationCreateOperationalTables1796477600003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational tables superadmin_import_migration_batches and superadmin_import_migration_errors.
 */
export class SuperadminImportMigrationCreateOperationalTables1796477600003 implements MigrationInterface {
  name = 'SuperadminImportMigrationCreateOperationalTables1796477600003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_import_migration_batches (
        id uuid PRIMARY KEY,
        library_id text NOT NULL,
        entity_type text NOT NULL,
        row_count integer NOT NULL,
        status text NOT NULL,
        requested_by text NULL,
        rolled_back_by text NULL,
        created_at timestamptz NOT NULL DEFAULT NOW(),
        updated_at timestamptz NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_import_migration_batches_library"
      ON public.superadmin_import_migration_batches (library_id, created_at DESC)
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_import_migration_errors (
        id uuid PRIMARY KEY,
        batch_id uuid NOT NULL,
        row_number integer NOT NULL,
        field_name text NOT NULL,
        error_code text NOT NULL,
        error_message text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_import_migration_errors_batch"
      ON public.superadmin_import_migration_errors (batch_id, row_number ASC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_import_migration_errors_batch"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_import_migration_errors`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_import_migration_batches_library"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_import_migration_batches`);
  }
}
