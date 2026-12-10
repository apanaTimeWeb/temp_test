// RESPONSIBILITY: Conditional owner-local DDL, not registered or approved for activation.
// FLOW: migration runner -> SuperadminFeaturesOverviewCreateConditionalDefaults1796477200002 -> PostgreSQL schema

import type {MigrationInterface, QueryRunner} from 'typeorm';

export class SuperadminFeaturesOverviewCreateConditionalDefaults1796477200002 implements MigrationInterface {
  name = 'SuperadminFeaturesOverviewCreateConditionalDefaults1796477200002';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_platform_feature_defaults (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      feature_id uuid NOT NULL,
      platform_default boolean NOT NULL,
      starter_plan_allowed boolean NOT NULL,
      professional_plan_allowed boolean NOT NULL,
      enterprise_plan_allowed boolean NOT NULL,
      revision int NOT NULL,
      CONSTRAINT "PK_superadmin_platform_feature_defaults" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_platform_feature_defaults_revision" CHECK (revision >= 0),
      CONSTRAINT "UQ_superadmin_platform_feature_defaults_feature" UNIQUE (feature_id),
      CONSTRAINT "FK_superadmin_platform_feature_defaults_feature" FOREIGN KEY (feature_id) REFERENCES public.feature_definitions(id) ON DELETE RESTRICT
    )`);


    await q.query(`CREATE FUNCTION public.block_superadmin_platform_feature_defaults_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_platform_feature_defaults FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_platform_feature_defaults_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_platform_feature_defaults FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_platform_feature_defaults_candidate_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_platform_feature_defaults IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_platform_feature_defaults) THEN RAISE EXCEPTION 'Refusing to remove nonempty feature evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_platform_feature_defaults');
    await q.query('DROP FUNCTION public.block_superadmin_platform_feature_defaults_candidate_write()');
  }
}
