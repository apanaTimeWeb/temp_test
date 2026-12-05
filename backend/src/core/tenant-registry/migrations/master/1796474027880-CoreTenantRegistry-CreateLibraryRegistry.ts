// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform tenant-registry.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreTenantRegistryCreateLibraryRegistry1796474027880 implements MigrationInterface {
  public readonly name = 'CoreTenantRegistryCreateLibraryRegistry1796474027880';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"libraries\" (\n  \"id\" uuid NOT NULL,\n  \"code\" text NOT NULL,\n  \"name\" text NOT NULL,\n  \"city\" text NOT NULL,\n  \"state\" text,\n  \"address\" text,\n  \"postal_code\" text,\n  \"country_code\" text,\n  \"legal_business_name\" text,\n  \"owner_name\" text,\n  \"contact_email\" text,\n  \"contact_phone\" text,\n  \"tax_registration_number\" text,\n  \"timezone\" text,\n  \"status\" text NOT NULL,\n  \"revision\" integer NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"website_url\" text,\n  CONSTRAINT \"PK_libraries\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_libraries_code\" UNIQUE (\"code\"),\n  CONSTRAINT \"CHK_libraries_rule_1\" CHECK (revision>=0),\n  CONSTRAINT \"CHK_libraries_rule_2\" CHECK (status IN ('DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED')),\n  CONSTRAINT \"CHK_libraries_rule_3\" CHECK (status = 'DRAFT' OR (timezone IS NOT NULL AND length(btrim(timezone)) > 0)),\n  CONSTRAINT \"CHK_libraries_rule_4\" CHECK (length(btrim(code)) > 0),\n  CONSTRAINT \"CHK_libraries_rule_5\" CHECK (length(btrim(name)) > 0),\n  CONSTRAINT \"CHK_libraries_rule_6\" CHECK (length(btrim(city)) > 0)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_libraries_status\" ON \"libraries\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_libraries_created_at\" ON \"libraries\" (\"created_at\")");
    await queryRunner.query("CREATE TABLE \"tenant_database_registries\" (\n  \"id\" uuid NOT NULL,\n  \"library_id\" uuid NOT NULL,\n  \"database_identifier\" text NOT NULL,\n  \"schema_version\" text,\n  \"status\" text NOT NULL,\n  \"provisioning_attempt_id\" uuid NOT NULL,\n  \"backup_policy_ref\" text,\n  \"verified_at\" timestamptz,\n  \"revision\" integer NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_tenant_database_registries\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_tenant_database_registries_library_id\" UNIQUE (\"library_id\"),\n  CONSTRAINT \"UQ_tenant_database_registries_database_identifier\" UNIQUE (\"database_identifier\"),\n  CONSTRAINT \"CHK_tenant_database_registries_rule_1\" CHECK (revision>=0),\n  CONSTRAINT \"CHK_tenant_database_registries_rule_2\" CHECK (database_identifier ~ '^[a-z][a-z0-9_]{0,62}$'),\n  CONSTRAINT \"CHK_tenant_database_registries_rule_3\" CHECK (status IN ('REQUESTED','PROVISIONING','MIGRATING','VERIFYING','ACTIVE','PROVISIONING_FAILED','MIGRATION_FAILED','SUSPENDED','DELETION_PENDING')),\n  CONSTRAINT \"CHK_tenant_database_registries_rule_4\" CHECK (status <> 'ACTIVE' OR (schema_version IS NOT NULL AND verified_at IS NOT NULL)),\n  CONSTRAINT \"FK_tenant_database_registries_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_database_registries_status\" ON \"tenant_database_registries\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_database_registries_created_at\" ON \"tenant_database_registries\" (\"created_at\")");
    await queryRunner.query("CREATE FUNCTION \"guard_registry_binding\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.library_id IS DISTINCT FROM OLD.library_id OR NEW.database_identifier IS DISTINCT FROM OLD.database_identifier THEN RAISE EXCEPTION 'Registry binding cannot be reassigned'; END IF; RETURN NEW; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_tenant_database_registries_binding\" BEFORE UPDATE ON \"tenant_database_registries\" FOR EACH ROW EXECUTE FUNCTION \"guard_registry_binding\"()");
    await queryRunner.query("CREATE FUNCTION \"deny_registry_delete\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Registry binding retained; authorized recovery required'; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_tenant_database_registries_retain\" BEFORE DELETE OR TRUNCATE ON \"tenant_database_registries\" FOR EACH STATEMENT EXECUTE FUNCTION \"deny_registry_delete\"()");
    await queryRunner.query("CREATE TABLE \"tenant_provisioning_attempts\" (\n  \"id\" uuid NOT NULL,\n  \"library_id\" uuid NOT NULL,\n  \"attempt_id\" uuid NOT NULL,\n  \"stage\" text NOT NULL,\n  \"status\" text NOT NULL,\n  \"occurred_at\" timestamptz NOT NULL,\n  \"error_code\" text,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_tenant_provisioning_attempts\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_tenant_provisioning_attempts_attempt_id_stage_occurred_at\" UNIQUE (\"attempt_id\", \"stage\", \"occurred_at\"),\n  CONSTRAINT \"FK_tenant_provisioning_attempts_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_provisioning_attempts_library_id\" ON \"tenant_provisioning_attempts\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_provisioning_attempts_status\" ON \"tenant_provisioning_attempts\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_provisioning_attempts_occurred_at\" ON \"tenant_provisioning_attempts\" (\"occurred_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_tenant_provisioning_attempts_created_at\" ON \"tenant_provisioning_attempts\" (\"created_at\")");
    await queryRunner.query("CREATE FUNCTION \"deny_mutation_tenant_provisioning_attempts\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Immutable record: tenant_provisioning_attempts'; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_tenant_provisioning_attempts_append_only\" BEFORE UPDATE OR DELETE OR TRUNCATE ON \"tenant_provisioning_attempts\" FOR EACH STATEMENT EXECUTE FUNCTION \"deny_mutation_tenant_provisioning_attempts\"()");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"tenant_provisioning_attempts\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"tenant_provisioning_attempts\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty tenant_provisioning_attempts; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"tenant_provisioning_attempts\"");
    await queryRunner.query("DROP FUNCTION \"deny_mutation_tenant_provisioning_attempts\"()");
    await queryRunner.query("LOCK TABLE \"tenant_database_registries\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"tenant_database_registries\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty tenant_database_registries; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"tenant_database_registries\"");
    await queryRunner.query("DROP FUNCTION \"guard_registry_binding\"()");
    await queryRunner.query("DROP FUNCTION \"deny_registry_delete\"()");
    await queryRunner.query("LOCK TABLE \"libraries\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"libraries\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty libraries; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"libraries\"");
  }
}
