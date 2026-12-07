// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform identity.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityCreateGlobalUsers1796474027874 implements MigrationInterface {
  public readonly name = 'CoreIdentityCreateGlobalUsers1796474027874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"users\" (\n  \"id\" uuid NOT NULL,\n  \"display_name\" text NOT NULL,\n  \"email\" text NOT NULL,\n  \"username\" text,\n  \"phone\" text,\n  \"status\" text NOT NULL,\n  \"revision\" integer NOT NULL,\n  \"password_hash\" text,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  CONSTRAINT \"PK_users\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_users_email\" UNIQUE (\"email\"),\n  CONSTRAINT \"CHK_users_rule_1\" CHECK (revision>=0),\n  CONSTRAINT \"CHK_users_rule_2\" CHECK (length(btrim(email)) > 0)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_users_status\" ON \"users\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_users_created_at\" ON \"users\" (\"created_at\")");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"users\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"users\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty users; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"users\"");
  }
}
