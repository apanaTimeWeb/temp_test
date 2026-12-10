// RESPONSIBILITY: TypeORM migration for plans-promotions: 1796477900004 SuperadminPlansPromotions CreateConditionalRedemptions.ts.
// FLOW: migration runner -> SuperadminPlansPromotionsCreateConditionalRedemptions1796477900004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate; all writes remain blocked. */
export class SuperadminPlansPromotionsCreateConditionalRedemptions1796477900004 implements MigrationInterface {
  name = 'SuperadminPlansPromotionsCreateConditionalRedemptions1796477900004';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query("CREATE TABLE public.superadmin_plans_promotion_redemptions (\n  id uuid NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  promotion_id uuid NOT NULL,\n  library_id uuid NOT NULL,\n  subscription_id uuid NULL,\n  redeemed_at timestamptz NOT NULL,\n  idempotency_key uuid NOT NULL,\n  CONSTRAINT \"PK_sa_promo_redemption\" PRIMARY KEY (id),\n  CONSTRAINT \"UQ_sa_promo_redemption_0\" UNIQUE (library_id,idempotency_key),\n  CONSTRAINT \"FK_sa_promo_redemption_0\" FOREIGN KEY (promotion_id) REFERENCES public.superadmin_saas_promotions(id) ON DELETE RESTRICT,\n  CONSTRAINT \"FK_sa_promo_redemption_1\" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,\n  CONSTRAINT \"FK_sa_promo_redemption_2\" FOREIGN KEY (subscription_id,library_id) REFERENCES public.superadmin_saas_subscriptions(id,library_id) ON DELETE RESTRICT,\n  CONSTRAINT \"CHK_sa_promo_redemption_redeemed_at\" CHECK (redeemed_at <= created_at)\n)");
    await q.query("CREATE INDEX \"IDX_sa_promo_redemption_0\" ON public.superadmin_plans_promotion_redemptions(promotion_id)");
    await q.query("CREATE INDEX \"IDX_sa_promo_redemption_1\" ON public.superadmin_plans_promotion_redemptions(subscription_id,library_id)");
    await q.query("CREATE INDEX \"IDX_sa_promo_redemption_promo_lib\" ON public.superadmin_plans_promotion_redemptions(promotion_id,library_id)");
    await q.query("CREATE FUNCTION public.block_sa_promo_redemption_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$");
    await q.query("CREATE TRIGGER sa_promo_redemption_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_plans_promotion_redemptions FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_promo_redemption_write()");
    await q.query("CREATE TRIGGER sa_promo_redemption_no_truncate BEFORE TRUNCATE ON public.superadmin_plans_promotion_redemptions FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_promo_redemption_write()");
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query("LOCK TABLE public.superadmin_plans_promotion_redemptions IN ACCESS EXCLUSIVE MODE");
    await q.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_plans_promotion_redemptions) THEN RAISE EXCEPTION 'Refusing to remove nonempty metadata'; END IF; END; $$");
    await q.query("DROP TABLE public.superadmin_plans_promotion_redemptions");
    await q.query("DROP FUNCTION public.block_sa_promo_redemption_write()");
  }
}
