// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform idempotency.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdempotencyCreateDurableIdempotency1796474027911 implements MigrationInterface {
  public readonly name = 'CoreIdempotencyCreateDurableIdempotency1796474027911';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"idempotency_keys\" (\n  \"id\" uuid NOT NULL,\n  \"actor_id\" uuid NOT NULL,\n  \"tenant_scope_key\" text NOT NULL,\n  \"endpoint_key\" text NOT NULL,\n  \"idempotency_key\" uuid NOT NULL,\n  \"request_fingerprint\" char(64) NOT NULL,\n  \"status\" text NOT NULL,\n  \"response_status\" integer,\n  \"response_payload\" jsonb,\n  \"expires_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_idempotency_keys\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_idempotency_keys_actor_id_tenant_scope_key_endpoint_20d0c7d3\" UNIQUE (\"actor_id\", \"tenant_scope_key\", \"endpoint_key\", \"idempotency_key\"),\n  CONSTRAINT \"CHK_idempotency_keys_rule_1\" CHECK (response_status IS NULL OR response_status BETWEEN 100 AND 599),\n  CONSTRAINT \"CHK_idempotency_keys_rule_2\" CHECK (request_fingerprint ~ '^[0-9a-f]{64}$'),\n  CONSTRAINT \"CHK_idempotency_keys_rule_3\" CHECK (length(btrim(tenant_scope_key)) > 0),\n  CONSTRAINT \"CHK_idempotency_keys_rule_4\" CHECK (length(btrim(endpoint_key)) > 0),\n  CONSTRAINT \"FK_idempotency_keys_users_actor_id\" FOREIGN KEY (\"actor_id\") REFERENCES \"users\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_idempotency_keys_actor_id\" ON \"idempotency_keys\" (\"actor_id\")");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"idempotency_keys\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"idempotency_keys\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty idempotency_keys; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"idempotency_keys\"");
  }
}
