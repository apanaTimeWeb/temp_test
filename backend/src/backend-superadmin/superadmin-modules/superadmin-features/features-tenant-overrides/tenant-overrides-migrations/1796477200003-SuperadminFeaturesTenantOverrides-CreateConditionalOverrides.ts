// RESPONSIBILITY: Conditional owner-local DDL, not registered or approved for activation.
import type {MigrationInterface, QueryRunner} from 'typeorm';
export class SuperadminFeaturesTenantOverridesCreateConditionalOverrides1796477200003 implements MigrationInterface {
  name = 'SuperadminFeaturesTenantOverridesCreateConditionalOverrides1796477200003';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE superadmin_tenant_feature_overrides (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      library_id uuid NOT NULL,
      branch_ref_id uuid NULL,
      feature_id uuid NOT NULL,
      override_status text NOT NULL,
      reason text NOT NULL,
      updated_by_id uuid NOT NULL,
      expires_at timestamptz NULL,
      revision int NOT NULL,
      CONSTRAINT "PK_superadmin_tenant_feature_overrides" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_tenant_feature_overrides_status" CHECK (override_status IN ('Force_Enabled','Force_Disabled')),
      CONSTRAINT "CHK_superadmin_tenant_feature_overrides_reason" CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_tenant_feature_overrides_revision" CHECK (revision >= 0),
      CONSTRAINT "FK_superadmin_tenant_feature_overrides_library" FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_tenant_feature_overrides_feature" FOREIGN KEY (feature_id) REFERENCES feature_definitions(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_tenant_feature_overrides_actor" FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_tenant_feature_overrides_library_feature" ON superadmin_tenant_feature_overrides(library_id,feature_id)');
    await q.query('CREATE INDEX "IDX_superadmin_tenant_feature_overrides_branch" ON superadmin_tenant_feature_overrides(branch_ref_id)');
    await q.query('CREATE INDEX "IDX_superadmin_tenant_feature_overrides_feature" ON superadmin_tenant_feature_overrides(feature_id)');
    await q.query('CREATE INDEX "IDX_superadmin_tenant_feature_overrides_actor" ON superadmin_tenant_feature_overrides(updated_by_id)');
    await q.query('CREATE INDEX "IDX_superadmin_tenant_feature_overrides_expiry" ON superadmin_tenant_feature_overrides(expires_at)');
    await q.query('CREATE UNIQUE INDEX "UQ_superadmin_tenant_feature_overrides_tenant_active" ON superadmin_tenant_feature_overrides(library_id,feature_id) WHERE branch_ref_id IS NULL AND deleted_at IS NULL');
    await q.query('CREATE UNIQUE INDEX "UQ_superadmin_tenant_feature_overrides_branch_active" ON superadmin_tenant_feature_overrides(library_id,branch_ref_id,feature_id) WHERE branch_ref_id IS NOT NULL AND deleted_at IS NULL');
    await q.query(`CREATE FUNCTION block_superadmin_tenant_feature_overrides_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON superadmin_tenant_feature_overrides FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_tenant_feature_overrides_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_tenant_feature_overrides FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_tenant_feature_overrides_candidate_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM superadmin_tenant_feature_overrides) THEN RAISE EXCEPTION 'Refusing to remove nonempty feature evidence'; END IF; END; $$`);
    await q.query('DROP TABLE superadmin_tenant_feature_overrides');
    await q.query('DROP FUNCTION block_superadmin_tenant_feature_overrides_candidate_write()');
  }
}
