// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration indexing active non-deleted SaaS promotions by expiry.
// FLOW: migration runner -> SuperadminPlansPromotionsAddActiveExpiryIndex1796479600007 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPromotionsAddActiveExpiryIndex1796479600007 implements MigrationInterface {
  public readonly name = 'SuperadminPlansPromotionsAddActiveExpiryIndex1796479600007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_promotions_active_expires" ON public."superadmin_saas_promotions" ("active", "expires_at") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_promotions_active_expires"');
  }
}
