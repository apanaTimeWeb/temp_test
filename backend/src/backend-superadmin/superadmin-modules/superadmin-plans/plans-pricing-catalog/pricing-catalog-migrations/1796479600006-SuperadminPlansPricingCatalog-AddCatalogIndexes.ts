// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration indexing superadmin SaaS plans by tier and popularity.
// FLOW: migration runner -> SuperadminPlansPricingCatalogAddCatalogIndexes1796479600006 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPricingCatalogAddCatalogIndexes1796479600006 implements MigrationInterface {
  public readonly name = 'SuperadminPlansPricingCatalogAddCatalogIndexes1796479600006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_plans_tier_active" ON public."superadmin_saas_plans" ("tier_type", "active") WHERE deleted_at IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_plans_popular_active" ON public."superadmin_saas_plans" ("is_popular", "active") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_plans_popular_active"');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_plans_tier_active"');
  }
}
