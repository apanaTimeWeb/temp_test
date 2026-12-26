// RESPONSIBILITY: Forward-only migration restoring the 16 sole indexes dropped by 1796600000040 plus missing seat_id lookup index (Rule 24, 39B, 100).
// FLOW: master-runtime-migrations.registry.ts -> AdminCoreRestoreDroppedIndexes1796600000109 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

const RESTORED_INDEXES = [
  ['IDX_adm_blk_gym_phone', 'public.admin_blacklist_entries (library_id, phone)'],
  ['IDX_adm_coupons_gym_status', 'public.admin_coupons (library_id, status)'],
  ['IDX_adm_enq_gym_branch_status', 'public.admin_enquiries (library_id, branch_id, status)'],
  ['IDX_adm_enq_fu_enquiry_id', 'public.admin_enquiry_follow_ups (enquiry_id)'],
  ['IDX_adm_lockers_gym_branch_status', 'public.admin_lockers (library_id, branch_id, status)'],
  ['IDX_adm_members_gym_branch_status', 'public.admin_members (library_id, branch_id, status)'],
  ['IDX_adm_members_master_user', 'public.admin_members (master_user_id)'],
  ['IDX_adm_members_seat_id', 'public.admin_members (seat_id)'],
  ['IDX_adm_mem_plans_gym_status', 'public.admin_membership_plans (library_id, status)'],
  ['IDX_adm_notif_gym_read', 'public.admin_notifications (library_id, is_read)'],
  ['IDX_adm_pay_gym_branch_date', 'public.admin_payments (library_id, branch_id, payment_date)'],
  ['IDX_adm_ref_vch_ref_id', 'public.admin_referral_payout_vouchers (referral_id)'],
  ['IDX_adm_refr_gym_member', 'public.admin_referrals (library_id, referrer_member_id)'],
  ['IDX_adm_ref_gym_status', 'public.admin_refunds (library_id, branch_id, status)'],
  ['IDX_adm_seats_gym_branch_status', 'public.admin_seats (library_id, branch_id, status)'],
  ['IDX_adm_sec_dep_gym_status', 'public.admin_security_deposits (library_id, branch_id, status)'],
  ['IDX_adm_wa_log_gym_status', 'public.admin_whatsapp_logs (library_id, branch_id, status)'],
] as const;

export class AdminCoreRestoreDroppedIndexes1796600000109 implements MigrationInterface {
  name = 'AdminCoreRestoreDroppedIndexes1796600000109';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [indexName, target] of RESTORED_INDEXES) {
      await queryRunner.query(`CREATE INDEX IF NOT EXISTS "${indexName}" ON ${target}`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [indexName] of RESTORED_INDEXES) {
      await queryRunner.query(`DROP INDEX IF EXISTS public."${indexName}"`);
    }
  }
}
