// RESPONSIBILITY: Conditional owner-local DDL, not registered or approved for activation.
import type {MigrationInterface, QueryRunner} from 'typeorm';
export class CoreFeatureGovernanceCreateConditionalDefinitions1796477200001 implements MigrationInterface {
  name = 'CoreFeatureGovernanceCreateConditionalDefinitions1796477200001';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.feature_definitions (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      feature_key text NOT NULL,
      name text NOT NULL,
      description text NOT NULL,
      category text NOT NULL,
      minimum_plan_tier text NULL,
      icon_name text NULL,
      endpoint_patterns jsonb NULL,
      revision int NOT NULL,
      CONSTRAINT "PK_feature_definitions" PRIMARY KEY (id),
      CONSTRAINT "CHK_feature_definitions_key" CHECK (feature_key ~ '^[A-Za-z][A-Za-z0-9_.-]{0,127}$'),
      CONSTRAINT "CHK_feature_definitions_name" CHECK (length(btrim(name)) BETWEEN 1 AND 200),
      CONSTRAINT "CHK_feature_definitions_description" CHECK (length(btrim(description)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_feature_definitions_category" CHECK (category IN ('core','operations','finance','engagement','developer')),
      CONSTRAINT "CHK_feature_definitions_tier" CHECK (minimum_plan_tier IS NULL OR minimum_plan_tier IN ('STARTER','PROFESSIONAL','ENTERPRISE')),
      CONSTRAINT "CHK_feature_definitions_patterns" CHECK (endpoint_patterns IS NULL OR jsonb_typeof(endpoint_patterns) = 'array'),
      CONSTRAINT "CHK_feature_definitions_revision" CHECK (revision >= 0),
      CONSTRAINT "UQ_feature_definitions_key" UNIQUE (feature_key)
    )`);
    await q.query('CREATE INDEX "IDX_feature_definitions_category" ON public.feature_definitions(category)');
    await q.query('CREATE INDEX "IDX_feature_defs_active_cat" ON public.feature_definitions(category, minimum_plan_tier) WHERE deleted_at IS NULL');

    await q.query(`CREATE FUNCTION public.block_feature_definitions_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.feature_definitions FOR EACH STATEMENT EXECUTE FUNCTION public.block_feature_definitions_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.feature_definitions FOR EACH STATEMENT EXECUTE FUNCTION public.block_feature_definitions_candidate_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.feature_definitions IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.feature_definitions) THEN RAISE EXCEPTION 'Refusing to remove nonempty feature evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.feature_definitions');
    await q.query('DROP FUNCTION public.block_feature_definitions_candidate_write()');
  }
}
