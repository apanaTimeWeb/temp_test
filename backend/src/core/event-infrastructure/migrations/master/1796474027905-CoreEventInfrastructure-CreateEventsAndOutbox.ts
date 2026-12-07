// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for platform event-infrastructure.
// Down rejects nonempty tables. Do not run on production without approved recovery and privileges.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreEventInfrastructureCreateEventsAndOutbox1796474027905 implements MigrationInterface {
  public readonly name = 'CoreEventInfrastructureCreateEventsAndOutbox1796474027905';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query("CREATE TABLE \"events_log\" (\n  \"id\" uuid NOT NULL,\n  \"event_id\" uuid NOT NULL,\n  \"event_type\" text NOT NULL,\n  \"aggregate_type\" text NOT NULL,\n  \"aggregate_id\" uuid NOT NULL,\n  \"occurred_at\" timestamptz NOT NULL,\n  \"library_id\" uuid,\n  \"schema_version\" integer NOT NULL,\n  \"payload\" jsonb NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_events_log\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_events_log_event_id\" UNIQUE (\"event_id\"),\n  CONSTRAINT \"CHK_events_log_rule_1\" CHECK (schema_version>0),\n  CONSTRAINT \"FK_events_log_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES \"libraries\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_events_log_library_id\" ON \"events_log\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_events_log_occurred_at\" ON \"events_log\" (\"occurred_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_events_log_created_at\" ON \"events_log\" (\"created_at\")");
    await queryRunner.query("CREATE FUNCTION \"deny_mutation_events_log\"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Immutable record: events_log'; END; $$");
    await queryRunner.query("CREATE TRIGGER \"TRG_events_log_append_only\" BEFORE UPDATE OR DELETE OR TRUNCATE ON \"events_log\" FOR EACH STATEMENT EXECUTE FUNCTION \"deny_mutation_events_log\"()");
    await queryRunner.query("CREATE TABLE \"outbox_events\" (\n  \"id\" uuid NOT NULL,\n  \"event_id\" uuid NOT NULL,\n  \"event_type\" text NOT NULL,\n  \"aggregate_id\" uuid NOT NULL,\n  \"payload\" jsonb NOT NULL,\n  \"schema_version\" integer NOT NULL,\n  \"available_at\" timestamptz NOT NULL,\n  \"published_at\" timestamptz,\n  \"attempt_count\" integer NOT NULL,\n  \"status\" text NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  CONSTRAINT \"PK_outbox_events\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_outbox_events_event_id\" UNIQUE (\"event_id\"),\n  CONSTRAINT \"CHK_outbox_events_rule_1\" CHECK (attempt_count>=0),\n  CONSTRAINT \"CHK_outbox_events_rule_2\" CHECK (schema_version>0)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_outbox_events_status\" ON \"outbox_events\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_outbox_events_created_at\" ON \"outbox_events\" (\"created_at\")");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query("LOCK TABLE \"outbox_events\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"outbox_events\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty outbox_events; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"outbox_events\"");
    await queryRunner.query("LOCK TABLE \"events_log\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"events_log\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty events_log; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE \"events_log\"");
    await queryRunner.query("DROP FUNCTION \"deny_mutation_events_log\"()");
  }
}
