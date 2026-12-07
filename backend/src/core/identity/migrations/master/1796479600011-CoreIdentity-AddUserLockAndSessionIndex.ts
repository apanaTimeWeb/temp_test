// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration adding user lock metadata and active session composite index.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddUserLockAndSessionIndex1796479600011 implements MigrationInterface {
  public readonly name = 'CoreIdentityAddUserLockAndSessionIndex1796479600011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "locked_at" timestamptz, ADD COLUMN IF NOT EXISTS "lock_reason" text',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_user_sessions_user_active" ON "user_sessions" ("user_id", "status", "expires_at") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query('LOCK TABLE "users" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM "users" WHERE locked_at IS NOT NULL OR lock_reason IS NOT NULL LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated lock columns from users; approved recovery required\'; END IF; END $$',
    );
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_user_sessions_user_active"');
    await queryRunner.query(
      'ALTER TABLE "users" DROP COLUMN IF EXISTS "lock_reason", DROP COLUMN IF EXISTS "locked_at"',
    );
  }
}
