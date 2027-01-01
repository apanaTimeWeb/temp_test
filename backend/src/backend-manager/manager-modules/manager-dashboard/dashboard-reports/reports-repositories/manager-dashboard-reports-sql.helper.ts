// RESPONSIBILITY: Parameterized SQL builders using live PG enums, branch-scoped joins, refunds deduction, currency matching, and tenant TZ.
// FLOW: ManagerDashboardReportsRepository -> manager-dashboard-reports-sql.helper.ts -> PostgreSQL

export const buildSqlQuery1 = (branchFilter: string): string => `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_students,
        COALESCE((
          SELECT ROUND((COUNT(*) FILTER (WHERE status::text IN ('PRESENT', 'LATE'))::numeric / NULLIF(GREATEST(COUNT(*), (
            SELECT COUNT(*)::int FROM public.admin_members
             WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}
          ) * GREATEST(1, ($3::date - $2::date) + 1)), 0)) * 100)::int
          FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date BETWEEN $2::date AND $3::date${branchFilter}
        ), 0) AS avg_attendance_pct,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND join_date BETWEEN $2::date AND $3::date${branchFilter}) AS new_admissions,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries`;

function buildShiftNetCollectedSql(tzParamIdx: number, activeOnly: boolean): string {
  const pmActive = activeOnly ? ` AND pm.deleted_at IS NULL AND pm.status::text = 'ACTIVE'` : '';
  const rmActive = activeOnly ? ` AND rm.deleted_at IS NULL AND rm.status::text = 'ACTIVE'` : '';
  return `(
          COALESCE((
            SELECT SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0))
              FROM public.admin_payments p
              JOIN public.admin_members pm
                ON pm.id = p.member_id AND pm.library_id = p.library_id AND pm.branch_id = p.branch_id
             WHERE p.library_id = sh.library_id AND p.branch_id = sh.branch_id AND pm.shift_id = sh.id${pmActive}
               AND UPPER(COALESCE(NULLIF(BTRIM(p.currency), ''), 'INR')) = UPPER(COALESCE(NULLIF(BTRIM(sh.currency), ''), 'INR'))
               AND p.payment_date BETWEEN $2::date AND $3::date
               AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED')
          ), 0) - COALESCE((
            SELECT SUM(r.refund_amount_minor)
              FROM public.admin_refunds r
              JOIN public.admin_members rm
                ON rm.id = r.member_id AND rm.library_id = r.library_id AND rm.branch_id = r.branch_id
             WHERE r.library_id = sh.library_id AND r.branch_id = sh.branch_id AND rm.shift_id = sh.id${rmActive}
               AND UPPER(COALESCE(NULLIF(BTRIM(r.currency), ''), 'INR')) = UPPER(COALESCE(NULLIF(BTRIM(sh.currency), ''), 'INR'))
               AND COALESCE(r.processed_date, (r.updated_at AT TIME ZONE $${tzParamIdx}::text)::date) BETWEEN $2::date AND $3::date
               AND r.deleted_at IS NULL AND r.status::text IN ('PROCESSED', 'DISBURSED')
          ), 0)
        )::bigint::text`;
}

export const buildSqlQuery2 = (branchFilterAliasSh: string, tzParamIdx: number): string => `SELECT
        sh.id::text AS shift_id,
        sh.name AS shift_name,
        sh.start_time,
        sh.end_time,
        CASE
          WHEN COALESCE(sh.capacity, 0) > 0 THEN
            CASE
              WHEN (SELECT COUNT(*)::int FROM public.admin_seats s
                     WHERE s.library_id = sh.library_id AND s.branch_id = sh.branch_id
                       AND s.deleted_at IS NULL AND s.status::text NOT IN ('MAINTENANCE', 'BROKEN')) > 0
              THEN LEAST(sh.capacity::int, (SELECT COUNT(*)::int FROM public.admin_seats s
                     WHERE s.library_id = sh.library_id AND s.branch_id = sh.branch_id
                       AND s.deleted_at IS NULL AND s.status::text NOT IN ('MAINTENANCE', 'BROKEN')))
              ELSE sh.capacity::int
            END
          ELSE (SELECT COUNT(*)::int FROM public.admin_seats s
                 WHERE s.library_id = sh.library_id AND s.branch_id = sh.branch_id
                   AND s.deleted_at IS NULL AND s.status::text NOT IN ('MAINTENANCE', 'BROKEN'))
        END AS capacity,
        COALESCE(sh.monthly_price_minor, 0)::text AS monthly_price_minor,
        UPPER(COALESCE(NULLIF(BTRIM(sh.currency), ''), 'INR')) AS currency,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status::text = 'ACTIVE')::int AS students_count,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL)::int AS total_members_count,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status::text = 'ACTIVE' AND m.fee_status::text = 'PAID')::int AS paid_students,
        ${buildShiftNetCollectedSql(tzParamIdx, false)} AS actual_collected_minor,
        ${buildShiftNetCollectedSql(tzParamIdx, true)} AS active_collected_minor
       FROM public.admin_shifts sh
       LEFT JOIN public.admin_members m
         ON (m.shift_id = sh.id OR sh.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
        AND m.library_id = sh.library_id AND m.branch_id = sh.branch_id
      WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchFilterAliasSh}
      GROUP BY sh.id, sh.name, sh.start_time, sh.end_time, sh.capacity, sh.monthly_price_minor, sh.currency
      ORDER BY sh.start_time ASC, sh.id ASC
      LIMIT 50`;

export const buildSqlQuery3 = (branchFilter: string): string => `SELECT
        TO_CHAR(d::date, 'DD Mon') AS period_label,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND join_date = d::date${branchFilter}) AS joined,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED')
            AND expiry_date = d::date${branchFilter}) AS exited
       FROM generate_series($2::date, $3::date, INTERVAL '1 day') d
      ORDER BY d::date ASC`;

export const buildSqlQuery4 = (branchFilter: string): string => `SELECT
        TO_CHAR(d::date, 'DD Mon') AS day_label,
        COALESCE((
          SELECT ROUND((COUNT(*) FILTER (WHERE status::text IN ('PRESENT', 'LATE'))::numeric / NULLIF(GREATEST(COUNT(*), (
            SELECT COUNT(*)::int FROM public.admin_members
             WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}
          )), 0)) * 100)::int
          FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = d::date${branchFilter}
        ), 0) AS avg_pct
       FROM generate_series($2::date, $3::date, INTERVAL '1 day') d
      ORDER BY d::date ASC`;

export const buildSqlQuery5 = (branchFilterAliasM: string): string => `SELECT
        m.id::text AS id,
        m.name,
        m.member_code,
        sh.name AS shift_name,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
        (SELECT MAX(a.attendance_date)::text
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.branch_id = m.branch_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('PRESENT', 'LATE')
            AND a.attendance_date <= $3::date) AS last_present
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
        AND m.consecutive_absent_days > 0
        AND EXISTS (
          SELECT 1 FROM public.manager_member_attendances ra
           WHERE ra.library_id = m.library_id AND ra.branch_id = m.branch_id AND ra.member_id = m.id
             AND ra.deleted_at IS NULL AND ra.status::text = 'ABSENT'
             AND ra.attendance_date BETWEEN $2::date AND $3::date
        )${branchFilterAliasM}
      ORDER BY m.consecutive_absent_days DESC, m.name ASC, m.id ASC
      LIMIT 10`;

export const buildSqlQuery6 = (branchFilter: string, tzParamIdx: number): string => `SELECT UPPER(COALESCE(NULLIF(BTRIM(status::text), ''), 'OPEN')) AS status, COUNT(*)::int AS total
         FROM public.admin_complaints
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND (created_at AT TIME ZONE $${tzParamIdx}::text)::date BETWEEN $2::date AND $3::date${branchFilter}
        GROUP BY 1
        ORDER BY total DESC, status ASC
        LIMIT 50`;

export const buildSqlQuery7 = (branchFilter: string, tzParamIdx: number): string => `SELECT
        TO_CHAR(date_trunc('month', COALESCE(enquiry_date, (created_at AT TIME ZONE $${tzParamIdx}::text)::date)), 'Mon YYYY') AS month_label,
        COUNT(*)::int AS new_enq,
        COUNT(*) FILTER (WHERE status::text = 'CONVERTED')::int AS converted
       FROM public.admin_enquiries
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND COALESCE(enquiry_date, (created_at AT TIME ZONE $${tzParamIdx}::text)::date) BETWEEN $2::date AND $3::date${branchFilter}
      GROUP BY date_trunc('month', COALESCE(enquiry_date, (created_at AT TIME ZONE $${tzParamIdx}::text)::date))
      ORDER BY date_trunc('month', COALESCE(enquiry_date, (created_at AT TIME ZONE $${tzParamIdx}::text)::date)) ASC
      LIMIT 24`;

export const buildSqlQuery8 = (branchFilter: string): string => `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (
          WHERE status::text = 'OCCUPIED'
            AND (allotted_date IS NULL OR allotted_date <= $3::date)
            AND (expiry_date IS NULL OR expiry_date >= $2::date)
        )::int AS occupied
       FROM public.admin_lockers
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}`;

export const buildSqlQuery9 = (branchFilterAliasLog: string, branchFilterAliasSeat: string, tzParamIdx: number): string => `SELECT id, item_name, location_name, reported_date, status
       FROM (
         SELECT l.id::text AS id,
                COALESCE(NULLIF(BTRIM(a.name), ''), NULLIF(BTRIM(l.issue), ''), 'Maintenance Order') AS item_name,
                a.location_within_branch AS location_name,
                l.reported_date::text AS reported_date,
                l.status::text AS status
           FROM public.manager_asset_maintenance_logs l
           LEFT JOIN public.admin_assets a
             ON a.id = l.asset_id AND a.library_id = l.library_id AND a.branch_id = l.branch_id AND a.deleted_at IS NULL
          WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL
            AND l.reported_date BETWEEN $2::date AND $3::date${branchFilterAliasLog}
         UNION ALL
         SELECT ('seat-' || s.id::text) AS id,
                ('Seat ' || s.seat_code || COALESCE(' (' || NULLIF(BTRIM(s.maintenance_note), '') || ')', '')) AS item_name,
                COALESCE(NULLIF(BTRIM(s.zone_label), ''), 'Study Hall') AS location_name,
                (COALESCE(s.updated_at, s.created_at) AT TIME ZONE $${tzParamIdx}::text)::date::text AS reported_date,
                s.status::text AS status
           FROM public.admin_seats s
          WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
            AND s.status::text IN ('MAINTENANCE', 'BROKEN')${branchFilterAliasSeat}
       ) maint
      ORDER BY reported_date DESC, id DESC
      LIMIT 25`;
