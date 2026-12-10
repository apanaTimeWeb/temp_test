// RESPONSIBILITY: ADDITIVE / guarded reversible TENANT_DB migration; explicit stream only.
// FLOW: migration runner -> SuperadminBranchesOverviewCreateBranches1796475552645 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBranchesOverviewCreateBranches1796475552645 implements MigrationInterface {
  public readonly name = 'SuperadminBranchesOverviewCreateBranches1796475552645';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("CREATE TABLE public.\"branches\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"library_id\" uuid NOT NULL,\n  \"code\" text NOT NULL,\n  \"name\" text NOT NULL,\n  \"city\" text NOT NULL,\n  \"state\" text,\n  \"address\" text,\n  \"postal_code\" text,\n  \"phone\" text,\n  \"email\" text,\n  \"opening_date\" date,\n  \"working_hours\" text,\n  \"weekly_holidays\" text,\n  \"capacity\" integer,\n  \"status\" text NOT NULL,\n  \"revision\" integer NOT NULL,\n  CONSTRAINT \"PK_branches\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_branches_library_id_code\" UNIQUE (\"library_id\", \"code\"),\n  CONSTRAINT \"UQ_branches_library_id_id\" UNIQUE (\"library_id\", \"id\"),\n  CONSTRAINT \"CHK_branches_code\" CHECK (length(btrim(code)) BETWEEN 2 AND 40 AND code ~ '^[A-Z0-9_-]+$'),\n  CONSTRAINT \"CHK_branches_name\" CHECK (length(btrim(name)) BETWEEN 2 AND 120),\n  CONSTRAINT \"CHK_branches_city\" CHECK (length(btrim(city)) >= 2),\n  CONSTRAINT \"CHK_branches_capacity\" CHECK (capacity IS NULL OR capacity >= 0),\n  CONSTRAINT \"CHK_branches_status\" CHECK (status IN ('active','suspended','deactivated','closed')),\n  CONSTRAINT \"CHK_branches_revision\" CHECK (revision >= 0)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_branches_library_id_status\" ON public.\"branches\" (\"library_id\", \"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_branches_library_id_created_at\" ON public.\"branches\" (\"library_id\", \"created_at\")");
    await queryRunner.query("CREATE TABLE public.\"branch_manager_assignments\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"library_id\" uuid NOT NULL,\n  \"branch_id\" uuid NOT NULL,\n  \"user_id\" uuid NOT NULL,\n  \"starts_at\" timestamptz NOT NULL,\n  \"ends_at\" timestamptz,\n  \"reason\" text,\n  CONSTRAINT \"PK_branch_manager_assignments\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_branch_manager_assignments_interval\" CHECK (ends_at IS NULL OR ends_at > starts_at),\n  CONSTRAINT \"CHK_branch_manager_assignments_reason\" CHECK (reason IS NULL OR length(btrim(reason)) >= 5),\n  CONSTRAINT \"FK_branch_manager_assignments_branches_library_id_branch_id\" FOREIGN KEY (\"library_id\", \"branch_id\") REFERENCES public.\"branches\" (\"library_id\", \"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_branch_manager_assignments_library_id_branch_id_starts_at\" ON public.\"branch_manager_assignments\" (\"library_id\", \"branch_id\", \"starts_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_branch_manager_assignments_user_id\" ON public.\"branch_manager_assignments\" (\"user_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_branch_manager_assignments_library_id_user_id\" ON public.\"branch_manager_assignments\" (\"library_id\", \"user_id\")");
    await queryRunner.query("CREATE UNIQUE INDEX \"UQ_branch_manager_assignments_active\" ON public.\"branch_manager_assignments\" (\"library_id\", \"branch_id\") WHERE ends_at IS NULL AND deleted_at IS NULL");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("LOCK TABLE public.\"branch_manager_assignments\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"branch_manager_assignments\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty branch_manager_assignments; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"branch_manager_assignments\"");
    await queryRunner.query("LOCK TABLE public.\"branches\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"branches\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty branches; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"branches\"");
  }
}
