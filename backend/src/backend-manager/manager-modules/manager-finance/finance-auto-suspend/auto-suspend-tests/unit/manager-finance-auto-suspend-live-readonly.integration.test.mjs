// RESPONSIBILITY: Read-only live PostgreSQL verification for finance-auto-suspend SQL and enum casts.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';
const TODAY = '2026-12-21';

describe('finance-auto-suspend live read-only PG verification', () => {
  it('verifies seat/allocation/member enums and runs read queries inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      await client.query(`SELECT 'FREE'::public.admin_seats_status_enum AS s`);
      await client.query(`SELECT 'RELEASED'::public.manager_seat_allocation_history_status_enum AS h`);
      await client.query(`SELECT 'SUSPENDED'::public.admin_members_status_enum AS m`);
      await client.query(`SELECT 'PAID'::public.admin_members_fee_status_enum AS f`);

      const count = await client.query(
        `SELECT COUNT(*)::int AS total
           FROM public.admin_members m
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
            AND (m.status::text = 'SUSPENDED' OR m.fee_status::text = 'DUE' OR COALESCE(m.consecutive_absent_days, 0) >= 3 OR (m.expiry_date IS NOT NULL AND m.expiry_date < $2::date))`,
        [ZERO_UUID, TODAY],
      );
      assert.equal(count.rows[0]?.total, 0);

      await client.query(
        `SELECT m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name AS "studentName",
                m.phone, s.seat_code AS "seatCode", COALESCE(sh.name, 'Full Day') AS shift,
                COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText",
                m.status::text AS status, m.fee_status::text AS "feeStatus"
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
          ORDER BY m.due_fee_minor DESC, m.consecutive_absent_days DESC, m.id ASC
          LIMIT 25 OFFSET 0`,
        [ZERO_UUID],
      );

      await client.query(
        `SELECT overdue_grace_days::int AS days_before_suspend
           FROM public.admin_auto_suspend_rules
          WHERE library_id = $1::uuid AND deleted_at IS NULL
          ORDER BY enabled DESC, updated_at DESC, id DESC LIMIT 1`,
        [ZERO_UUID],
      );

      await client.query(
        `SELECT COUNT(*) FILTER (WHERE status::text = 'SUSPENDED')::int AS currently_suspended,
                COUNT(*) FILTER (WHERE status::text = 'ACTIVE' AND updated_at >= date_trunc('month', $2::date))::int AS restored_month
           FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL`,
        [ZERO_UUID, TODAY],
      );
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
