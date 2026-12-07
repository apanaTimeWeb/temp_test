// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform audit.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreAuditCreateAuditRecords1796474027898 implements MigrationInterface {
  public readonly name = 'CoreAuditCreateAuditRecords1796474027898';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"audit_logs\" (\n  \"id\" uuid NOT NULL,\n  \"actor_id\" uuid,\n  \"operation\" text NOT NULL,\n  \"occurred_at\" timestamptz NOT NULL,\n  \"outcome\" text NOT NULL,\n  \"resource_type\" text,\n  \"resource_id\" text,\n  \"request_id\" uuid,\n  \"reason\" text,\n  \"library_id\" uuid,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_audit_logs\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"FK_audit_logs_users_actor_id\" FOREIGN KEY (\"actor_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_audit_logs_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_audit_logs_actor_id\" ON \"audit_logs\" (\"actor_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_audit_logs_library_id\" ON \"audit_logs\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_audit_logs_occurred_at\" ON \"audit_logs\" (\"occurred_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_audit_logs_created_at\" ON \"audit_logs\" (\"created_at\")");
    await queryRunner.query("CREATE FUNCTION \"deny_mutation_audit_logs\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Immutable record: audit_logs'; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_audit_logs_append_only\" BEFORE UPDATE OR DELETE OR TRUNCATE ON \"audit_logs\" FOR EACH STATEMENT EXECUTE FUNCTION \"deny_mutation_audit_logs\"()");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"audit_logs\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"audit_logs\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty audit_logs; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"audit_logs\"");
    await queryRunner.query("DROP FUNCTION \"deny_mutation_audit_logs\"()");
  }
}
