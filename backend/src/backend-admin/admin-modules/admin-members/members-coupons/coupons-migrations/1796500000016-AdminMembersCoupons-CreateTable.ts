// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_coupons (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_coupons -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersCouponsCreateTable1796500000016 implements MigrationInterface {
  name = 'AdminMembersCouponsCreateTable1796500000016';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_coupons (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        code varchar(40) NOT NULL,
        discount_type varchar(16) NOT NULL,
        discount_value integer NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        used_count integer NOT NULL DEFAULT 0,
        max_uses integer NOT NULL DEFAULT 100,
        valid_until date NOT NULL,
        branch_applicability varchar(120),
        status varchar(24) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_coupons PRIMARY KEY (id),
        CONSTRAINT UQ_adm_coupons_gym_code UNIQUE (library_id, code),
        CONSTRAINT CHK_adm_coupons_val_pos CHECK (discount_value > 0),
        CONSTRAINT CHK_adm_coupons_uses_nonneg CHECK (used_count >= 0 AND max_uses > 0),
        CONSTRAINT CHK_adm_coupons_type CHECK (discount_type IN ('FLAT', 'PERCENT')),
        CONSTRAINT CHK_adm_coupons_status CHECK (status IN ('ACTIVE', 'EXPIRED', 'DISABLED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_coupons_gym_status
      ON public.admin_coupons (library_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_coupons_gym_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_coupons`);
  }
}
