// RESPONSIBILITY: Forward-only migration adding partial unique index on active branch codes (UPPER(btrim(code))) preventing race duplicates.
// FLOW: run-master-migrations -> SuperadminBranchesOverviewUniqueActiveCodeIndex1796600000069 -> PostgreSQL public.branches

import { databaseName, uuid } from '@/core/database/database-policy.js';

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBranchesOverviewUniqueActiveCodeIndex1796600000069 implements MigrationInterface {
  public readonly name = 'SuperadminBranchesOverviewUniqueActiveCodeIndex1796600000069';

  private async verifyBoundary(runner: QueryRunner): Promise<void> {
    if (!runner.isTransactionActive) throw new Error('BRANCH migration requires active transaction');
    const rows: unknown = await runner.query(
      "SELECT current_database() AS database_name, current_setting('library.tenant_database', true) AS expected_database, current_setting('library.master_database', true) AS master_database, current_setting('library.tenant_id', true) AS library_id, current_setting('library.runtime_scope', true) AS runtime_scope",
    );
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error('BRANCH migration boundary missing');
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
      throw new Error('BRANCH migration boundary mismatch');
    }
  }

  public async up(runner: QueryRunner): Promise<void> {
    await this.verifyBoundary(runner);
    await runner.query(`
      DO $chk$ BEGIN
        IF EXISTS (
          SELECT 1
          FROM public."branches"
          WHERE "deleted_at" IS NULL
          GROUP BY UPPER(btrim("code"))
          HAVING COUNT(*) > 1
        ) THEN
          RAISE EXCEPTION 'Cannot create UQ_branches_code_active: duplicate active branch codes exist';
        END IF;
      END $chk$;
    `);
    await runner.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "UQ_branches_code_active" ON public."branches" (UPPER(btrim("code"))) WHERE "deleted_at" IS NULL',
    );
  }

  public async down(runner: QueryRunner): Promise<void> {
    await this.verifyBoundary(runner);
    await runner.query('DROP INDEX IF EXISTS public."UQ_branches_code_active"');
  }
}
