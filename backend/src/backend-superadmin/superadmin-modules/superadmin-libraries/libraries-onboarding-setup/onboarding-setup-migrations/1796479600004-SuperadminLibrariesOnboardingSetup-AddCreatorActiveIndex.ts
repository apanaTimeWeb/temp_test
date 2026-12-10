// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration indexing active creator onboarding drafts.
// FLOW: migration runner -> SuperadminLibrariesOnboardingSetupAddCreatorActiveIndex1796479600004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminLibrariesOnboardingSetupAddCreatorActiveIndex1796479600004 implements MigrationInterface {
  public readonly name = 'SuperadminLibrariesOnboardingSetupAddCreatorActiveIndex1796479600004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_lib_onboarding_creator_active" ON public."superadmin_libraries_onboarding_setups" ("created_by_id", "created_at") WHERE library_id IS NULL AND deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_lib_onboarding_creator_active"');
  }
}
