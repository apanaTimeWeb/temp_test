// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration; explicit stream only.
// FLOW: migration runner -> SuperadminLibrariesOnboardingSetupCreateDrafts1796475552644 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminLibrariesOnboardingSetupCreateDrafts1796475552644 implements MigrationInterface {
  public readonly name = 'SuperadminLibrariesOnboardingSetupCreateDrafts1796475552644';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("CREATE TABLE public.\"superadmin_libraries_onboarding_setups\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"library_id\" uuid,\n  \"created_by_id\" uuid NOT NULL,\n  \"library_name\" text NOT NULL,\n  \"address\" text NOT NULL,\n  \"city\" text NOT NULL,\n  \"gst\" text,\n  \"seat_count\" integer NOT NULL,\n  \"seat_prefix\" varchar(3) NOT NULL,\n  \"shift_draft\" jsonb NOT NULL,\n  \"plan_draft\" jsonb NOT NULL,\n  \"workflow_view\" text NOT NULL,\n  \"revision\" integer NOT NULL,\n  CONSTRAINT \"PK_superadmin_libraries_onboarding_setups\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_seats\" CHECK (seat_count BETWEEN 1 AND 9999),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_prefix\" CHECK (length(btrim(seat_prefix)) BETWEEN 1 AND 3),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_revision\" CHECK (revision >= 0),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_name\" CHECK (length(btrim(library_name)) BETWEEN 2 AND 120),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_address\" CHECK (length(btrim(address)) BETWEEN 5 AND 300),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_city\" CHECK (length(btrim(city)) BETWEEN 2 AND 120),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_shifts\" CHECK (CASE WHEN jsonb_typeof(shift_draft) = 'array' THEN jsonb_array_length(shift_draft) BETWEEN 1 AND 100 ELSE false END),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_plans\" CHECK (CASE WHEN jsonb_typeof(plan_draft) = 'array' THEN jsonb_array_length(plan_draft) BETWEEN 1 AND 100 ELSE false END),\n  CONSTRAINT \"CHK_superadmin_libraries_onboarding_setups_workflow\" CHECK (workflow_view = 'overview'),\n  CONSTRAINT \"FK_superadmin_libraries_onboarding_setups_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES public.\"libraries\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_superadmin_libraries_onboarding_setups_users_created_by_id\" FOREIGN KEY (\"created_by_id\") REFERENCES public.\"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_libraries_onboarding_setups_library_id\" ON public.\"superadmin_libraries_onboarding_setups\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_libraries_onboarding_setups_created_by_id\" ON public.\"superadmin_libraries_onboarding_setups\" (\"created_by_id\")");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("LOCK TABLE public.\"superadmin_libraries_onboarding_setups\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"superadmin_libraries_onboarding_setups\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty superadmin_libraries_onboarding_setups; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"superadmin_libraries_onboarding_setups\"");
  }
}
