// RESPONSIBILITY: Create manager_idempotency_keys table cleanly via migrations instead of relying on runtime DDL.
// FLOW: TypeORM migration runner -> public.manager_idempotency_keys

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerCoreIdempotencyCreateTable1796600000029 implements MigrationInterface {
  name = 'ManagerCoreIdempotencyCreateTable1796600000029';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_idempotency_keys (
        cache_key text NOT NULL,
        actor_id text NOT NULL,
        library_id text NOT NULL,
        branch_id text NULL,
        endpoint text NOT NULL,
        idempotency_key text NOT NULL,
        payload_hash text NOT NULL,
        response_body jsonb NOT NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT NOW(),
        CONSTRAINT "PK_mgr_idempotency_keys" PRIMARY KEY (cache_key)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_idem_expires_at"
      ON public.manager_idempotency_keys (expires_at);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_idem_expires_at";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_idempotency_keys;`);
  }
}
