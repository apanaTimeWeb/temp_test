// RESPONSIBILITY: Parameterized SQL builder helpers for Rule 75 compliance.
// FLOW: ManagerSeatsMatrixRepositoryBase -> manager-seats-matrix-base-sql.helper.ts

export const buildSqlQuery1 = (where: string | number, limitIdx?: number, offsetIdx?: number): string => `SELECT
        s.id AS uuid,
        s.seat_code,
        s.status,
        s.zone_label,
        m.name AS student_name,
        m.gender AS student_gender,
        m.member_code AS smart_id,
        sh.name AS shift_name,
        m.expiry_date::text AS expiry_date,
        (m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '3 days')::date) AS is_expiring
       FROM public.admin_seats s
       LEFT JOIN public.admin_members m
         ON m.library_id = s.library_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.status = 'ACTIVE'
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC${limitIdx && offsetIdx ? `
      LIMIT $${limitIdx} OFFSET $${offsetIdx}` : ' LIMIT 1'}`;

export const buildSqlQuery2 = (where: string | number, limitIdx: number, offsetIdx: number): string => `SELECT
        m.id,
        m.name AS student_name,
        m.member_code AS smart_id,
        s.seat_code AS seat_no,
        COALESCE(sh.name, 'Full Day') AS shift_name,
        lk.locker_code AS locker_no,
        COALESCE(m.join_date, CURRENT_DATE)::text AS valid_from,
        m.expiry_date::text AS valid_till,
        GREATEST(0, COALESCE((m.expiry_date - CURRENT_DATE)::int, 0)) AS days_left,
        m.status AS member_status
       FROM public.admin_members m
       JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}`;
