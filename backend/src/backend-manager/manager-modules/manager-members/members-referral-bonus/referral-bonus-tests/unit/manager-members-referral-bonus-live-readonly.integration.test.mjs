// RESPONSIBILITY: Live read-only PostgreSQL enum, revision, and referral SQL check (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersReferralBonus live read-only PG check', () => {
  it('verifies live enum, revision columns, and branch-scoped referral SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT table_name, column_name, udt_name
           FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('admin_referrals', 'admin_referral_payout_vouchers', 'admin_members')`,
      );
      const colMap = new Map(cols.rows.map((r) => [`${r.table_name}.${r.column_name}`, r.udt_name]));
      assert.equal(colMap.get('admin_referrals.revision'), 'int4');
      assert.equal(colMap.get('admin_referral_payout_vouchers.revision'), 'int4');
      assert.equal(colMap.get('admin_members.revision'), 'int4');
      assert.equal(colMap.get('admin_referral_payout_vouchers.mode'), 'admin_referral_payout_vouchers_mode_enum');

      const rows = await client.query(
        `SELECT r.id, r.branch_id, r.referrer_member_id, m.name AS referrer_name,
                r.referred_member_names, r.bonus_earned_minor::text,
                r.redeemed_minor::text, r.balance_minor::text, r.currency, r.created_at::text,
                (SELECT v.mode::text FROM public.admin_referral_payout_vouchers v
                  WHERE v.library_id = r.library_id AND v.branch_id = r.branch_id
                    AND v.referral_id = r.id AND v.deleted_at IS NULL
                  ORDER BY v.created_at DESC, v.id DESC LIMIT 1) AS latest_mode
           FROM public.admin_referrals r
           JOIN public.admin_members m
             ON m.id = r.referrer_member_id AND m.library_id = r.library_id
            AND m.branch_id = r.branch_id AND m.deleted_at IS NULL
          WHERE r.library_id = $1::uuid AND r.branch_id = $2::uuid AND r.deleted_at IS NULL
          ORDER BY r.created_at DESC, r.id DESC
          LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, ZERO_UUID, 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
