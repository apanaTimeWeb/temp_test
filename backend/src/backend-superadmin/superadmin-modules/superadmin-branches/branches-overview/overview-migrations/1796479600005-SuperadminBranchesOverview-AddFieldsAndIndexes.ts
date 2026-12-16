// RESPONSIBILITY: ADDITIVE, guarded reversible TENANT_DB migration adding frontend parity columns and search indexes to public.branches.
// FLOW: migration runner -> SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005 -> PostgreSQL schema

import { databaseName, uuid } from '@/core/database/database-policy.js';

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005 implements MigrationInterface {
  public readonly name = 'SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005';

  private async verifyBoundary(runner: QueryRunner): Promise<void> {
    if (!runner.isTransactionActive) throw new Error('TENANT migration requires transaction');
    const rows: unknown = await runner.query(
      "SELECT current_database() AS database_name, current_setting('library.tenant_database', true) AS expected_database, current_setting('library.master_database', true) AS master_database, current_setting('library.tenant_id', true) AS library_id, current_setting('library.runtime_scope', true) AS runtime_scope",
    );
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error('TENANT migration boundary missing');
    const row = rows[0] as Record<string, unknown>;
    if (row?.runtime_scope === 'master' && !row.expected_database && !row.library_id) {
      return;
    }
    if (
      !row ||
      !databaseName(row.expected_database) ||
      !databaseName(row.master_database) ||
      row.database_name !== row.expected_database ||
      row.database_name === row.master_database ||
      !uuid(row.library_id)
    ) {
      throw new Error('TENANT migration boundary mismatch');
    }
  }

  public async up(runner: QueryRunner): Promise<void> {
    await this.verifyBoundary(runner);
    await runner.query(
      'ALTER TABLE public."branches" ADD COLUMN IF NOT EXISTS "shifts_count" integer, ADD COLUMN IF NOT EXISTS "allowed_modules" jsonb, ADD COLUMN IF NOT EXISTS "logo_url" text, ADD COLUMN IF NOT EXISTS "closed_at" timestamptz, ADD COLUMN IF NOT EXISTS "closure_notes" text',
    );
    await runner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_branches_shifts_count\') THEN ALTER TABLE public."branches" ADD CONSTRAINT "CHK_branches_shifts_count" CHECK (shifts_count IS NULL OR shifts_count BETWEEN 1 AND 24); END IF; END $$',
    );
    await runner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_branches_allowed_modules\') THEN ALTER TABLE public."branches" ADD CONSTRAINT "CHK_branches_allowed_modules" CHECK (allowed_modules IS NULL OR jsonb_typeof(allowed_modules) = \'object\'); END IF; END $$',
    );
    await runner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_branches_closure_notes\') THEN ALTER TABLE public."branches" ADD CONSTRAINT "CHK_branches_closure_notes" CHECK (closure_notes IS NULL OR length(btrim(closure_notes)) >= 5); END IF; END $$',
    );
    await runner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_branches_gym_active_status" ON public."branches" ("library_id", "status", "created_at") WHERE deleted_at IS NULL',
    );
    await runner.query('CREATE INDEX IF NOT EXISTS "IDX_branches_library_id_name" ON public."branches" ("library_id", "name")');
    await runner.query('CREATE INDEX IF NOT EXISTS "IDX_branches_library_id_city" ON public."branches" ("library_id", "city")');
  }

  public async down(runner: QueryRunner): Promise<void> {
    await this.verifyBoundary(runner);
    await runner.query('LOCK TABLE public."branches" IN ACCESS EXCLUSIVE MODE');
    await runner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM public."branches" WHERE shifts_count IS NOT NULL OR allowed_modules IS NOT NULL OR logo_url IS NOT NULL OR closed_at IS NOT NULL OR closure_notes IS NOT NULL LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated columns from branches; approved recovery required\'; END IF; END $$',
    );
    await runner.query('DROP INDEX IF EXISTS public."IDX_branches_library_id_city"');
    await runner.query('DROP INDEX IF EXISTS public."IDX_branches_library_id_name"');
    await runner.query('DROP INDEX IF EXISTS public."IDX_branches_gym_active_status"');
    await runner.query('ALTER TABLE public."branches" DROP CONSTRAINT IF EXISTS "CHK_branches_closure_notes"');
    await runner.query('ALTER TABLE public."branches" DROP CONSTRAINT IF EXISTS "CHK_branches_allowed_modules"');
    await runner.query('ALTER TABLE public."branches" DROP CONSTRAINT IF EXISTS "CHK_branches_shifts_count"');
    await runner.query(
      'ALTER TABLE public."branches" DROP COLUMN IF EXISTS "closure_notes", DROP COLUMN IF EXISTS "closed_at", DROP COLUMN IF EXISTS "logo_url", DROP COLUMN IF EXISTS "allowed_modules", DROP COLUMN IF EXISTS "shifts_count"',
    );
  }
}
