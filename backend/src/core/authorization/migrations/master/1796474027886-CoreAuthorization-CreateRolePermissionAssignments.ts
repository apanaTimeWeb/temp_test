// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform authorization.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreAuthorizationCreateRolePermissionAssignments1796474027886 implements MigrationInterface {
  public readonly name = 'CoreAuthorizationCreateRolePermissionAssignments1796474027886';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"roles\" (\n  \"id\" uuid NOT NULL,\n  \"name\" text NOT NULL,\n  \"description\" text NOT NULL,\n  \"role_category\" text,\n  \"scope\" text,\n  \"is_system_role\" boolean,\n  \"temporary_expiry_allowed\" boolean,\n  \"revision\" integer NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_roles\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_roles_rule_1\" CHECK (revision>=0),\n  CONSTRAINT \"CHK_roles_rule_2\" CHECK (length(btrim(name)) > 0)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_roles_created_at\" ON \"roles\" (\"created_at\")");
    await queryRunner.query("CREATE TABLE \"permissions\" (\n  \"id\" uuid NOT NULL,\n  \"permission_key\" text NOT NULL,\n  \"module_key\" text NOT NULL,\n  \"action_key\" text NOT NULL,\n  \"description\" text,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_permissions\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_permissions_permission_key\" UNIQUE (\"permission_key\")\n)");
    await queryRunner.query("CREATE INDEX \"IDX_permissions_created_at\" ON \"permissions\" (\"created_at\")");
    await queryRunner.query("CREATE TABLE \"permission_role_assignments\" (\n  \"id\" uuid NOT NULL,\n  \"role_id\" uuid NOT NULL,\n  \"permission_id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_permission_role_assignments\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_permission_role_assignments_role_id_permission_id\" UNIQUE (\"role_id\", \"permission_id\"),\n  CONSTRAINT \"FK_permission_role_assignments_roles_role_id\" FOREIGN KEY (\"role_id\") REFERENCES \"roles\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_permission_role_assignments_permissions_permission_id\" FOREIGN KEY (\"permission_id\") REFERENCES \"permissions\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_permission_role_assignments_role_id\" ON \"permission_role_assignments\" (\"role_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_permission_role_assignments_permission_id\" ON \"permission_role_assignments\" (\"permission_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_permission_role_assignments_created_at\" ON \"permission_role_assignments\" (\"created_at\")");
    await queryRunner.query("CREATE TABLE \"role_user_assignments\" (\n  \"id\" uuid NOT NULL,\n  \"role_id\" uuid NOT NULL,\n  \"user_id\" uuid NOT NULL,\n  \"library_id\" uuid,\n  \"branch_ref_id\" uuid,\n  \"expires_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_role_user_assignments\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_role_user_assignments_rule_1\" CHECK (branch_ref_id IS NULL OR library_id IS NOT NULL),\n  CONSTRAINT \"FK_role_user_assignments_roles_role_id\" FOREIGN KEY (\"role_id\") REFERENCES \"roles\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_role_user_assignments_users_user_id\" FOREIGN KEY (\"user_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_role_user_assignments_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_role_id\" ON \"role_user_assignments\" (\"role_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_user_id\" ON \"role_user_assignments\" (\"user_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_library_id\" ON \"role_user_assignments\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_branch_ref_id\" ON \"role_user_assignments\" (\"branch_ref_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_created_at\" ON \"role_user_assignments\" (\"created_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_role_user_assignments_expires_at\" ON \"role_user_assignments\" (\"expires_at\")");
    await queryRunner.query("CREATE UNIQUE INDEX \"UQ_role_user_assignments_platform_live\" ON \"role_user_assignments\" (\"role_id\", \"user_id\") WHERE deleted_at IS NULL AND library_id IS NULL AND branch_ref_id IS NULL");
    await queryRunner.query("CREATE UNIQUE INDEX \"UQ_role_user_assignments_library_live\" ON \"role_user_assignments\" (\"role_id\", \"user_id\", \"library_id\") WHERE deleted_at IS NULL AND library_id IS NOT NULL AND branch_ref_id IS NULL");
    await queryRunner.query("CREATE UNIQUE INDEX \"UQ_role_user_assignments_branch_live\" ON \"role_user_assignments\" (\"role_id\", \"user_id\", \"library_id\", \"branch_ref_id\") WHERE deleted_at IS NULL AND library_id IS NOT NULL AND branch_ref_id IS NOT NULL");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"role_user_assignments\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"role_user_assignments\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty role_user_assignments; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"role_user_assignments\"");
    await queryRunner.query("LOCK TABLE \"permission_role_assignments\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"permission_role_assignments\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty permission_role_assignments; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"permission_role_assignments\"");
    await queryRunner.query("LOCK TABLE \"permissions\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"permissions\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty permissions; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"permissions\"");
    await queryRunner.query("LOCK TABLE \"roles\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"roles\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty roles; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"roles\"");
  }
}
