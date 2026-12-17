// RESPONSIBILITY: ADDITIVE, guarded reversible TENANT_DB/MASTER_DB migration ensuring public.branches.state exists on legacy databases.
// FLOW: migration runner -> SuperadminBranchesOverviewEnsureStateColumn1796600000030 -> PostgreSQL schema

import { databaseName, uuid } from '@/core/database/database-policy.js';

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBranchesOverviewEnsureStateColumn1796600000030 implements MigrationInterface {
  public readonly name = 'SuperadminBranchesOverviewEnsureStateColumn1796600000030';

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
    await runner.query('ALTER TABLE public."branches" ADD COLUMN IF NOT EXISTS "state" text');
  }

  public async down(runner: QueryRunner): Promise<void> {
    await this.verifyBoundary(runner);
    await runner.query('LOCK TABLE public."branches" IN ACCESS EXCLUSIVE MODE');
    await runner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM public."branches" WHERE state IS NOT NULL LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated column state from branches; approved recovery required\'; END IF; END $$',
    );
    await runner.query('ALTER TABLE public."branches" DROP COLUMN IF EXISTS "state"');
  }
}
