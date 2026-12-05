// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform identity.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityCreateIdentitySecurityRecords1796474027892 implements MigrationInterface {
  public readonly name = 'CoreIdentityCreateIdentitySecurityRecords1796474027892';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"user_sessions\" (\n  \"id\" uuid NOT NULL,\n  \"user_id\" uuid NOT NULL,\n  \"device\" text NOT NULL,\n  \"last_seen_at\" timestamptz NOT NULL,\n  \"status\" text NOT NULL,\n  \"started_at\" timestamptz,\n  \"expires_at\" timestamptz,\n  \"revoked_at\" timestamptz,\n  \"session_token_hash\" text,\n  \"revision\" integer NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_user_sessions\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_user_sessions_rule_1\" CHECK (revision>=0),\n  CONSTRAINT \"FK_user_sessions_users_user_id\" FOREIGN KEY (\"user_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_user_sessions_user_id\" ON \"user_sessions\" (\"user_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_sessions_status\" ON \"user_sessions\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_sessions_created_at\" ON \"user_sessions\" (\"created_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_sessions_expires_at\" ON \"user_sessions\" (\"expires_at\")");
    await queryRunner.query("CREATE TABLE \"user_login_attempts\" (\n  \"id\" uuid NOT NULL,\n  \"user_id\" uuid,\n  \"occurred_at\" timestamptz NOT NULL,\n  \"ip_address\" inet,\n  \"device\" text,\n  \"browser\" text,\n  \"status\" text NOT NULL,\n  \"failure_reason\" text,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_user_login_attempts\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"FK_user_login_attempts_users_user_id\" FOREIGN KEY (\"user_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_user_login_attempts_user_id\" ON \"user_login_attempts\" (\"user_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_login_attempts_status\" ON \"user_login_attempts\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_login_attempts_occurred_at\" ON \"user_login_attempts\" (\"occurred_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_login_attempts_created_at\" ON \"user_login_attempts\" (\"created_at\")");
    await queryRunner.query("CREATE FUNCTION \"deny_mutation_user_login_attempts\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Immutable record: user_login_attempts'; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_user_login_attempts_append_only\" BEFORE UPDATE OR DELETE OR TRUNCATE ON \"user_login_attempts\" FOR EACH STATEMENT EXECUTE FUNCTION \"deny_mutation_user_login_attempts\"()");
    await queryRunner.query("CREATE TABLE \"user_mfa_enrollments\" (\n  \"id\" uuid NOT NULL,\n  \"user_id\" uuid NOT NULL,\n  \"method\" text NOT NULL,\n  \"status\" text NOT NULL,\n  \"enrolled_at\" timestamptz,\n  \"last_verified_at\" timestamptz,\n  \"secret_ref\" text,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_user_mfa_enrollments\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_user_mfa_enrollments_user_id_method\" UNIQUE (\"user_id\", \"method\"),\n  CONSTRAINT \"FK_user_mfa_enrollments_users_user_id\" FOREIGN KEY (\"user_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_user_mfa_enrollments_user_id\" ON \"user_mfa_enrollments\" (\"user_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_mfa_enrollments_status\" ON \"user_mfa_enrollments\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_mfa_enrollments_created_at\" ON \"user_mfa_enrollments\" (\"created_at\")");
    await queryRunner.query("CREATE TABLE \"user_invitations\" (\n  \"id\" uuid NOT NULL,\n  \"library_id\" uuid NOT NULL,\n  \"user_id\" uuid,\n  \"recipient_email\" text NOT NULL,\n  \"token_digest\" text NOT NULL,\n  \"expires_at\" timestamptz NOT NULL,\n  \"consumed_at\" timestamptz,\n  \"revoked_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_user_invitations\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_user_invitations_token_digest\" UNIQUE (\"token_digest\"),\n  CONSTRAINT \"CHK_user_invitations_rule_1\" CHECK (consumed_at IS NULL OR consumed_at <= expires_at),\n  CONSTRAINT \"CHK_user_invitations_rule_2\" CHECK (expires_at > created_at),\n  CONSTRAINT \"CHK_user_invitations_rule_3\" CHECK (consumed_at IS NULL OR consumed_at >= created_at),\n  CONSTRAINT \"CHK_user_invitations_rule_4\" CHECK (revoked_at IS NULL OR revoked_at >= created_at),\n  CONSTRAINT \"CHK_user_invitations_rule_5\" CHECK (NOT (consumed_at IS NOT NULL AND revoked_at IS NOT NULL)),\n  CONSTRAINT \"FK_user_invitations_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_user_invitations_users_user_id\" FOREIGN KEY (\"user_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_user_invitations_library_id\" ON \"user_invitations\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_user_invitations_user_id\" ON \"user_invitations\" (\"user_id\")");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"user_invitations\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"user_invitations\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty user_invitations; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"user_invitations\"");
    await queryRunner.query("LOCK TABLE \"user_mfa_enrollments\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"user_mfa_enrollments\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty user_mfa_enrollments; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"user_mfa_enrollments\"");
    await queryRunner.query("LOCK TABLE \"user_login_attempts\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"user_login_attempts\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty user_login_attempts; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"user_login_attempts\"");
    await queryRunner.query("DROP FUNCTION \"deny_mutation_user_login_attempts\"()");
    await queryRunner.query("LOCK TABLE \"user_sessions\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"user_sessions\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty user_sessions; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"user_sessions\"");
  }
}
