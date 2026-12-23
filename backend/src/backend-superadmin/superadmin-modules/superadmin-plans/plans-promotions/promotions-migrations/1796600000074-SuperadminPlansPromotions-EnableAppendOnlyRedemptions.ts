// RESPONSIBILITY: Replace Phase-1 INSERT block with append-only immutable trigger on public.superadmin_plans_promotion_redemptions so real checkouts can record redemptions.
// FLOW: migration runner -> SuperadminPlansPromotionsEnableAppendOnlyRedemptions1796600000074 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPromotionsEnableAppendOnlyRedemptions1796600000074 implements MigrationInterface {
  name = 'SuperadminPlansPromotionsEnableAppendOnlyRedemptions1796600000074';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'DROP TRIGGER IF EXISTS sa_promo_redemption_no_write ON public.superadmin_plans_promotion_redemptions',
    );
    await q.query(`
      CREATE OR REPLACE FUNCTION public.block_sa_promo_redemption_write()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'Promotion redemptions ledger is append-only; UPDATE, DELETE, and TRUNCATE are forbidden'
          USING ERRCODE = '55000';
      END;
      $$
    `);
    await q.query(
      'DROP TRIGGER IF EXISTS sa_promo_redemption_append_only ON public.superadmin_plans_promotion_redemptions',
    );
    await q.query(`
      CREATE TRIGGER sa_promo_redemption_append_only
      BEFORE UPDATE OR DELETE ON public.superadmin_plans_promotion_redemptions
      FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_promo_redemption_write()
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      'DROP TRIGGER IF EXISTS sa_promo_redemption_append_only ON public.superadmin_plans_promotion_redemptions',
    );
    await q.query(`
      CREATE OR REPLACE FUNCTION public.block_sa_promo_redemption_write()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000';
      END;
      $$
    `);
    await q.query(
      'DROP TRIGGER IF EXISTS sa_promo_redemption_no_write ON public.superadmin_plans_promotion_redemptions',
    );
    await q.query(`
      CREATE TRIGGER sa_promo_redemption_no_write
      BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_plans_promotion_redemptions
      FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_promo_redemption_write()
    `);
  }
}
