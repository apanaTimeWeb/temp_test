// RESPONSIBILITY: TENANT_DB migration creating manager_member_trust_scores with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_member_trust_scores

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceTrustScoresCreateTable1796600000024 implements MigrationInterface {
  name = 'ManagerFinanceTrustScoresCreateTable1796600000024';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_member_trust_scores (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        trust_score integer NOT NULL DEFAULT 100,
        total_promises integer NOT NULL DEFAULT 0,
        times_changed integer NOT NULL DEFAULT 0,
        fulfilled_count integer NOT NULL DEFAULT 0,
        badge varchar(32) NOT NULL DEFAULT 'RELIABLE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_trust" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_trust_gym_member" UNIQUE (library_id, member_id),
        CONSTRAINT "CHK_mgr_trust_score_rng" CHECK (trust_score BETWEEN 0 AND 100),
        CONSTRAINT "CHK_mgr_trust_badge" CHECK (badge IN ('RELIABLE', 'MODERATE', 'LOW'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_trust_gym_br_badge"
      ON public.manager_member_trust_scores (library_id, branch_id, badge)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_trust_gym_br_badge";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_member_trust_scores;`);
  }
}
