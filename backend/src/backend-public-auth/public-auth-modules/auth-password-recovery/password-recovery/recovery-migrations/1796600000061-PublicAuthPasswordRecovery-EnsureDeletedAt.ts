// RESPONSIBILITY: Forward additive MASTER_DB migration reconciling missing soft-delete `deleted_at` column on legacy `public.password_reset_otps` tables (Rule 24, Rule 29).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM MigrationExecutor -> PostgreSQL public.password_reset_otps

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PublicAuthPasswordRecoveryEnsureDeletedAt1796600000061 implements MigrationInterface {
  public readonly name = 'PublicAuthPasswordRecoveryEnsureDeletedAt1796600000061';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('MASTER migration requires transaction');
    }
    await queryRunner.query(
      'ALTER TABLE public."password_reset_otps" ADD COLUMN IF NOT EXISTS "deleted_at" timestamptz',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error('MASTER rollback requires transaction');
    }
    await queryRunner.query(
      `DO $$ BEGIN
         IF EXISTS (SELECT 1 FROM public."password_reset_otps" WHERE deleted_at IS NOT NULL LIMIT 1) THEN
           RAISE EXCEPTION 'Refusing to drop password_reset_otps.deleted_at while soft-deleted rows exist';
         END IF;
       END $$`,
    );
    await queryRunner.query('ALTER TABLE public."password_reset_otps" DROP COLUMN IF EXISTS "deleted_at"');
  }
}
