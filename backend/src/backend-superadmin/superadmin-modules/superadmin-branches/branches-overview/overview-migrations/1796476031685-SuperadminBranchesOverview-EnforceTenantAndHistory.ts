// RESPONSIBILITY: ADDITIVE, guarded reversible TENANT_DB-only hardening; no existing migration rewritten.
// FLOW: migration runner -> SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685 -> PostgreSQL schema

import { databaseName, uuid } from '@/core/database/database-policy.js';

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685 implements MigrationInterface {
  public readonly name = 'SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685';

  private async verifyBoundary(runner: QueryRunner): Promise<string | null> {
    if (!runner.isTransactionActive) throw new Error('TENANT migration requires transaction');
    const rows: unknown = await runner.query("SELECT current_database() AS database_name, current_setting('library.tenant_database', true) AS expected_database, current_setting('library.master_database', true) AS master_database, current_setting('library.tenant_id', true) AS library_id, current_setting('library.runtime_scope', true) AS runtime_scope");
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error('TENANT migration boundary missing');
    const row = rows[0] as Record<string, unknown>;
    if (row?.runtime_scope === 'master' && !row.expected_database && !row.library_id) {
      return null;
    }
    if (!row || !databaseName(row.expected_database) || !databaseName(row.master_database) || row.database_name !== row.expected_database || row.database_name === row.master_database || !uuid(row.library_id)) throw new Error('TENANT migration boundary mismatch');
    return row.library_id;
  }

  public async up(runner: QueryRunner): Promise<void> {
    const gym = await this.verifyBoundary(runner);
    if (gym === null) return;
    // Only UUID syntax from validated trusted connection settings enters the DDL literal.
    await runner.query("ALTER TABLE public.branches ADD CONSTRAINT \"CHK_branches_bound_gym\" CHECK (library_id = '" + gym + "'::uuid)");
    await runner.query("ALTER TABLE public.branch_manager_assignments ADD CONSTRAINT \"CHK_branch_manager_assignments_bound_gym\" CHECK (library_id = '" + gym + "'::uuid)");
    // Existing invalid/soft-deleted history must be reconciled, not silently rewritten.
    await runner.query('ALTER TABLE public.branch_manager_assignments ADD CONSTRAINT "CHK_branch_manager_assignments_history_retained" CHECK (deleted_at IS NULL)');
    await runner.query("CREATE FUNCTION public.guard_branch_manager_assignment_history() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF TG_OP <> 'UPDATE' THEN RAISE EXCEPTION 'Manager assignment history cannot be deleted'; END IF; IF OLD.ends_at IS NOT NULL OR NEW.ends_at IS NULL OR NEW.id IS DISTINCT FROM OLD.id OR NEW.library_id IS DISTINCT FROM OLD.library_id OR NEW.branch_id IS DISTINCT FROM OLD.branch_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.reason IS DISTINCT FROM OLD.reason OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN RAISE EXCEPTION 'Only closing an open manager assignment is allowed'; END IF; RETURN NEW; END; $$");
    await runner.query('CREATE TRIGGER "TRG_branch_manager_assignments_history" BEFORE UPDATE OR DELETE ON public.branch_manager_assignments FOR EACH ROW EXECUTE FUNCTION public.guard_branch_manager_assignment_history()');
    await runner.query('CREATE TRIGGER "TRG_branch_manager_assignments_truncate" BEFORE TRUNCATE ON public.branch_manager_assignments FOR EACH STATEMENT EXECUTE FUNCTION public.guard_branch_manager_assignment_history()');
  }

  public async down(runner: QueryRunner): Promise<void> {
    const gym = await this.verifyBoundary(runner);
    if (gym === null) return;
    await runner.query('LOCK TABLE public.branches, public.branch_manager_assignments IN ACCESS EXCLUSIVE MODE');
    await runner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.branches LIMIT 1) OR EXISTS (SELECT 1 FROM public.branch_manager_assignments LIMIT 1) THEN RAISE EXCEPTION 'Refusing to remove tenant integrity guards from nonempty schema; approved recovery required'; END IF; END $$");
    await runner.query('DROP TRIGGER "TRG_branch_manager_assignments_truncate" ON public.branch_manager_assignments');
    await runner.query('DROP TRIGGER "TRG_branch_manager_assignments_history" ON public.branch_manager_assignments');
    await runner.query('DROP FUNCTION public.guard_branch_manager_assignment_history()');
    await runner.query('ALTER TABLE public.branch_manager_assignments DROP CONSTRAINT "CHK_branch_manager_assignments_history_retained"');
    await runner.query('ALTER TABLE public.branch_manager_assignments DROP CONSTRAINT "CHK_branch_manager_assignments_bound_gym"');
    await runner.query('ALTER TABLE public.branches DROP CONSTRAINT "CHK_branches_bound_gym"');
  }
}
