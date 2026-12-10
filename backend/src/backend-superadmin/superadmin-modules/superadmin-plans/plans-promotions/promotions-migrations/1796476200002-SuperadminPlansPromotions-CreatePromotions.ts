// RESPONSIBILITY: Additive MASTER_DB migration; explicit stream and transaction only.
// FLOW: migration runner -> SuperadminPlansPromotionsCreatePromotions1796476200002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPromotionsCreatePromotions1796476200002 implements MigrationInterface {
  public readonly name = 'SuperadminPlansPromotionsCreatePromotions1796476200002';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("CREATE TABLE public.\"superadmin_saas_promotions\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"code\" text NOT NULL,\n  \"description\" text,\n  \"active\" boolean NOT NULL,\n  \"discount_kind\" text NOT NULL,\n  \"discount_amount_minor\" bigint,\n  \"currency\" char(3),\n  \"discount_percent\" numeric(7,4),\n  \"expires_at\" timestamptz,\n  \"max_uses\" integer,\n  \"revision\" integer NOT NULL,\n  CONSTRAINT \"PK_superadmin_saas_promotions\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"UQ_superadmin_saas_promotions_code\" UNIQUE (\"code\"),\n  CONSTRAINT \"CHK_superadmin_saas_promotions_code\" CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),\n  CONSTRAINT \"CHK_superadmin_saas_promotions_discount\" CHECK ((discount_kind = 'FIXED' AND discount_amount_minor IS NOT NULL AND discount_amount_minor > 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$' AND discount_percent IS NULL) OR (discount_kind = 'PERCENT' AND discount_percent IS NOT NULL AND discount_percent > 0 AND discount_percent <= 100 AND discount_amount_minor IS NULL AND currency IS NULL)),\n  CONSTRAINT \"CHK_superadmin_saas_promotions_max_uses\" CHECK (max_uses IS NULL OR max_uses >= 0),\n  CONSTRAINT \"CHK_superadmin_saas_promotions_revision\" CHECK (revision >= 0),\n  CONSTRAINT \"CHK_superadmin_saas_promotions_retire\" CHECK (deleted_at IS NULL OR active = false)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_promotions_expires_at\" ON public.\"superadmin_saas_promotions\" (\"expires_at\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_promotions_active\" ON public.\"superadmin_saas_promotions\" (\"active\")");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("LOCK TABLE public.\"superadmin_saas_promotions\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"superadmin_saas_promotions\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty superadmin_saas_promotions; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"superadmin_saas_promotions\"");
  }
}
