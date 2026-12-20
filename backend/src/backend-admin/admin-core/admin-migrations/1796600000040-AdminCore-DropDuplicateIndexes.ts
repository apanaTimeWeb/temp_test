// RESPONSIBILITY: Forward migration dropping 16 redundant lowercase duplicate indexes on admin_* tables (Rule 24, 39B).
// FLOW: master-runtime-migrations.registry.ts -> AdminCoreDropDuplicateIndexes1796600000040 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

const DUPLICATE_INDEXES = [
  ['idx_adm_blk_gym_phone', 'public.admin_blacklist_entries (library_id, phone)'],
  ['idx_adm_coupons_gym_status', 'public.admin_coupons (library_id, status)'],
  ['idx_adm_enq_gym_branch_status', 'public.admin_enquiries (library_id, branch_id, status)'],
  ['idx_adm_enq_fu_enquiry_id', 'public.admin_enquiry_follow_ups (enquiry_id)'],
  ['idx_adm_lockers_gym_branch_status', 'public.admin_lockers (library_id, branch_id, status)'],
  ['idx_adm_members_gym_branch_status', 'public.admin_members (library_id, branch_id, status)'],
  ['idx_adm_members_master_user', 'public.admin_members (master_user_id)'],
  ['idx_adm_mem_plans_gym_status', 'public.admin_membership_plans (library_id, status)'],
  ['idx_adm_notif_gym_read', 'public.admin_notifications (library_id, is_read)'],
  ['idx_adm_pay_gym_branch_date', 'public.admin_payments (library_id, branch_id, payment_date)'],
  ['idx_adm_ref_vch_ref_id', 'public.admin_referral_payout_vouchers (referral_id)'],
  ['idx_adm_refr_gym_member', 'public.admin_referrals (library_id, referrer_member_id)'],
  ['idx_adm_ref_gym_status', 'public.admin_refunds (library_id, branch_id, status)'],
  ['idx_adm_seats_gym_branch_status', 'public.admin_seats (library_id, branch_id, status)'],
  ['idx_adm_sec_dep_gym_status', 'public.admin_security_deposits (library_id, branch_id, status)'],
  ['idx_adm_wa_log_gym_status', 'public.admin_whatsapp_logs (library_id, branch_id, status)'],
] as const;

export class AdminCoreDropDuplicateIndexes1796600000040 implements MigrationInterface {
  name = 'AdminCoreDropDuplicateIndexes1796600000040';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [indexName] of DUPLICATE_INDEXES) {
      await queryRunner.query(`DROP INDEX IF EXISTS public.${indexName}`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [indexName, target] of DUPLICATE_INDEXES) {
      await queryRunner.query(`CREATE INDEX IF NOT EXISTS ${indexName} ON ${target}`);
    }
  }
}
