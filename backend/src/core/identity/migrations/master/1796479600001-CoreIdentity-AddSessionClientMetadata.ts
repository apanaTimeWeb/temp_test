// RESPONSIBILITY: Add nullable session client metadata columns (ip_address, browser, location) for Rule 82A parity.
// FLOW: TypeORM master migration -> user_sessions table -> CoreUserSessionsEntity parity.
import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds nullable client telemetry columns (`ip_address`, `browser`, `location`) to `public.user_sessions`.
 * Preserves existing session rows with NULL defaults and supports clean reversible rollback.
 */
export class CoreIdentityAddSessionClientMetadata1796479600001 implements MigrationInterface {
  readonly name = 'CoreIdentityAddSessionClientMetadata1796479600001';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('IDENTITY.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query(
      'ALTER TABLE "user_sessions" ADD COLUMN "ip_address" varchar(64), ADD COLUMN "browser" text, ADD COLUMN "location" text',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('IDENTITY.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('LOCK TABLE "user_sessions" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      "DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"user_sessions\" WHERE ip_address IS NOT NULL OR browser IS NOT NULL OR location IS NOT NULL) THEN RAISE EXCEPTION 'Refusing to drop nonempty session client metadata'; END IF; END $$",
    );
    await queryRunner.query(
      'ALTER TABLE "user_sessions" DROP COLUMN "ip_address", DROP COLUMN "browser", DROP COLUMN "location"',
    );
  }
}
