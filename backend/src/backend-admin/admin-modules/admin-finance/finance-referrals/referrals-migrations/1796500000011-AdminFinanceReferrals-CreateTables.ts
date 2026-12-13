// RESPONSIBILITY: TypeORM migration creating TENANT_DB tables admin_referrals & admin_referral_payout_vouchers (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates tables -> down() drops tables safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceReferralsCreateTables1796500000011 implements MigrationInterface {
  name = 'AdminFinanceReferralsCreateTables1796500000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_referrals (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        referrer_member_id uuid NOT NULL,
        referred_member_names jsonb NOT NULL DEFAULT '[]'::jsonb,
        bonus_earned_minor bigint NOT NULL DEFAULT 0,
        redeemed_minor bigint NOT NULL DEFAULT 0,
        balance_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_referrals PRIMARY KEY (id),
        CONSTRAINT CHK_adm_refr_bal_nonneg CHECK (bonus_earned_minor >= 0 AND redeemed_minor >= 0 AND balance_minor >= 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_refr_gym_member
      ON public.admin_referrals (library_id, referrer_member_id)
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_referral_payout_vouchers (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        referral_id uuid NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        mode varchar(24) NOT NULL,
        utr_reference varchar(120),
        authorized_by varchar(120) NOT NULL,
        notes text,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_ref_vouchers PRIMARY KEY (id),
        CONSTRAINT FK_adm_ref_vch_referral_id FOREIGN KEY (referral_id) REFERENCES public.admin_referrals (id) ON DELETE CASCADE,
        CONSTRAINT CHK_adm_ref_vch_amt_pos CHECK (amount_minor > 0),
        CONSTRAINT CHK_adm_ref_vch_mode CHECK (mode IN ('FEE_ADJUSTMENT', 'CASH_UPI'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_ref_vch_ref_id
      ON public.admin_referral_payout_vouchers (referral_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_ref_vch_ref_id`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_referral_payout_vouchers`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_refr_gym_member`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_referrals`);
  }
}
