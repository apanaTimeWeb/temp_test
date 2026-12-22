// RESPONSIBILITY: Read-only live PostgreSQL verification of all dashboard-overview aggregate and widget SQL queries.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';
const TODAY = '2026-12-21';

describe('dashboard-overview live read-only PG verification', () => {
  it('executes counts and all 5 widget queries inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      const counts = await client.query(
        `SELECT
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE') AS total_members,
          (SELECT COUNT(*)::int FROM public.manager_member_attendances WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date BETWEEN $2::date AND $3::date AND status::text IN ('PRESENT', 'LATE')) AS today_attendance,
          (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND COALESCE(enquiry_date, created_at::date) BETWEEN $2::date AND $3::date) AS new_enquiries_today,
          (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL) AS total_seats,
          (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND fee_status::text = 'DUE') AS fees_due_count,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND expiry_date IS NOT NULL AND expiry_date BETWEEN $4::date AND ($4::date + 7)) AS renewals_due_count,
          (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')) AS open_enquiries_count,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND COALESCE(consecutive_absent_days, 0) >= 3) AS dropout_risk_count,
          (SELECT COUNT(*)::int FROM public.admin_complaints WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text IN ('OPEN', 'IN_PROGRESS') OR is_escalated_to_hq = true) AND status::text <> 'RESOLVED') AS facility_tickets_count,
          (SELECT COUNT(*)::int FROM public.manager_member_attendances WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = $4::date AND is_overstay = true) AS overstay_count,
          COALESCE((SELECT SUM(CASE WHEN mode = 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END) FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED') AND payment_date BETWEEN $2::date AND $3::date), 0)::bigint::text AS cash_minor_text,
          COALESCE((SELECT SUM(CASE WHEN mode <> 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END) FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED') AND payment_date BETWEEN $2::date AND $3::date), 0)::bigint::text AS digital_minor_text,
          EXISTS (SELECT 1 FROM public.admin_daily_settlements WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'APPROVED'::public.admin_daily_settlements_status_enum AND settlement_date BETWEEN $2::date AND $3::date) AS settlement_verified`,
        [ZERO_UUID, TODAY, TODAY, TODAY],
      );
      assert.equal(counts.rows[0]?.cash_minor_text, '0');
      assert.equal(counts.rows[0]?.digital_minor_text, '0');

      await client.query(
        `SELECT s.seat_code, s.status::text AS status,
                EXISTS (SELECT 1 FROM public.admin_members m WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN $2::date AND ($2::date + 3)) AS is_expiring
           FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL ORDER BY s.seat_code ASC, s.id ASC LIMIT 100`,
        [ZERO_UUID, TODAY],
      );
      await client.query(
        `SELECT m.name, m.member_code, sh.name AS shift_name FROM public.admin_members m LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL ORDER BY m.created_at DESC, m.id DESC LIMIT 5`,
        [ZERO_UUID],
      );
      await client.query(
        `SELECT id, name, phone, status::text AS status FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 5`,
        [ZERO_UUID],
      );
      await client.query(
        `SELECT name, start_time, end_time FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true ORDER BY start_time ASC, id ASC LIMIT 1`,
        [ZERO_UUID],
      );
      await client.query(
        `SELECT m.id, m.name, m.member_code AS smart_id, s.seat_code AS seat, sh.name AS shift, b.name AS branch, m.phone,
                CASE WHEN m.dob IS NOT NULL THEN EXTRACT(YEAR FROM AGE($2::date, m.dob))::int ELSE NULL END AS age
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
           LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE' AND m.dob IS NOT NULL
            AND EXTRACT(MONTH FROM m.dob) = EXTRACT(MONTH FROM $2::date)
            AND EXTRACT(DAY FROM m.dob) = EXTRACT(DAY FROM $2::date)
          ORDER BY m.name ASC, m.id ASC LIMIT 12`,
        [ZERO_UUID, TODAY],
      );
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
