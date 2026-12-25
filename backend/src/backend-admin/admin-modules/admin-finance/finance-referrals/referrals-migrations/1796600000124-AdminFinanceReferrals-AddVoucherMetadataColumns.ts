// RESPONSIBILITY: Forward additive migration adding voucher payout metadata columns to public.admin_referral_payout_vouchers.
// FLOW: TypeORM migration runner -> up() adds nullable columns -> down() drops columns safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceReferralsAddVoucherMetadataColumns1796600000124 implements MigrationInterface {
  name = 'AdminFinanceReferralsAddVoucherMetadataColumns1796600000124';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_referral_payout_vouchers
        ADD COLUMN IF NOT EXISTS student_upi varchar(120),
        ADD COLUMN IF NOT EXISTS sub_channel varchar(40),
        ADD COLUMN IF NOT EXISTS invoice_credit_note varchar(120)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_referral_payout_vouchers
        DROP COLUMN IF EXISTS invoice_credit_note,
        DROP COLUMN IF EXISTS sub_channel,
        DROP COLUMN IF EXISTS student_upi
    `);
  }
}
