// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration adding UI parity columns and query indexes to public.libraries.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreTenantRegistryAddLibraryUiAndIndexes1796479600003 implements MigrationInterface {
  public readonly name = 'CoreTenantRegistryAddLibraryUiAndIndexes1796479600003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query(
      'ALTER TABLE "libraries" ADD COLUMN IF NOT EXISTS "logo_url" text, ADD COLUMN IF NOT EXISTS "admin_panel_enabled" boolean NOT NULL DEFAULT true, ADD COLUMN IF NOT EXISTS "manager_modules" jsonb',
    );
    await queryRunner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_libraries_manager_modules\') THEN ALTER TABLE "libraries" ADD CONSTRAINT "CHK_libraries_manager_modules" CHECK (manager_modules IS NULL OR jsonb_typeof(manager_modules) = \'object\'); END IF; END $$',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_libraries_active_status_created" ON "libraries" ("status", "created_at") WHERE deleted_at IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_libraries_city_active" ON "libraries" ("city") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query('LOCK TABLE "libraries" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM "libraries" WHERE logo_url IS NOT NULL OR manager_modules IS NOT NULL OR admin_panel_enabled = false LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated UI columns from libraries; approved recovery required\'; END IF; END $$',
    );
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_libraries_city_active"');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_libraries_active_status_created"');
    await queryRunner.query('ALTER TABLE "libraries" DROP CONSTRAINT IF EXISTS "CHK_libraries_manager_modules"');
    await queryRunner.query(
      'ALTER TABLE "libraries" DROP COLUMN IF EXISTS "manager_modules", DROP COLUMN IF EXISTS "admin_panel_enabled", DROP COLUMN IF EXISTS "logo_url"',
    );
  }
}
