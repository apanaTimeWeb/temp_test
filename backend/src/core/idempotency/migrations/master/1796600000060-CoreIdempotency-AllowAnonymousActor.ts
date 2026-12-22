// RESPONSIBILITY: Forward additive MASTER_DB migration enabling anonymous (actor_id IS NULL) idempotency rows for anti-enumeration public auth flows (Rule 24, Rule 103).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM MigrationExecutor -> PostgreSQL public.idempotency_keys

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdempotencyAllowAnonymousActor1796600000060 implements MigrationInterface {
  public readonly name = 'CoreIdempotencyAllowAnonymousActor1796600000060';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('MASTER migration requires transaction');
    }
    await queryRunner.query(
      `ALTER TABLE public.idempotency_keys ALTER COLUMN actor_id DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_idempotency_keys_anon_scope_endpoint_key"
       ON public.idempotency_keys (tenant_scope_key, endpoint_key, idempotency_key)
       WHERE actor_id IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('MASTER rollback requires transaction');
    }
    await queryRunner.query(
      `DO $$ BEGIN
         IF EXISTS (SELECT 1 FROM public.idempotency_keys WHERE actor_id IS NULL LIMIT 1) THEN
           RAISE EXCEPTION 'Refusing to restore NOT NULL on idempotency_keys.actor_id while anonymous rows exist';
         END IF;
       END $$`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_idempotency_keys_anon_scope_endpoint_key"`);
    await queryRunner.query(`ALTER TABLE public.idempotency_keys ALTER COLUMN actor_id SET NOT NULL`);
  }
}
