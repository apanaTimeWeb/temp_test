// RESPONSIBILITY: Parameterized SQL constants with branch-scoped joins, explicit PG enum casts, and revision bumps.
// FLOW: repositories -> manager-members-group-admission-sql.constants.ts

export const SQL_QUERY_1 = `SELECT g.id, g.branch_id, g.group_name, g.organization_name, g.coordinator_name, g.coordinator_phone,
              g.plan_id, g.member_count, g.discount_minor::text, g.total_fee_minor::text,
              COALESCE((
                SELECT SUM(sub.due_amount_minor)::bigint::text
                  FROM public.manager_member_subscriptions sub
                  JOIN public.admin_members am
                    ON am.id = sub.member_id AND am.library_id = sub.library_id AND am.branch_id = sub.branch_id AND am.deleted_at IS NULL
                 WHERE sub.library_id = g.library_id AND sub.branch_id = g.branch_id
                   AND am.admission_group_id = g.id AND sub.deleted_at IS NULL
              ), '0') AS due_minor,
              g.currency, g.status::text AS status,
              g.created_at::text,
              (SELECT sh.name
                 FROM public.admin_members am
                 JOIN public.admin_shifts sh
                   ON sh.id = am.shift_id AND sh.library_id = g.library_id
                  AND sh.branch_id = g.branch_id AND sh.deleted_at IS NULL
                WHERE am.library_id = g.library_id AND am.branch_id = g.branch_id
                  AND am.admission_group_id = g.id AND am.deleted_at IS NULL
                ORDER BY am.created_at ASC, am.id ASC
                LIMIT 1) AS shift_name
         FROM public.manager_admission_groups g
        WHERE g.library_id = $1::uuid AND g.id = $2::uuid AND g.deleted_at IS NULL
        LIMIT 1`;

export const SQL_QUERY_2 = `SELECT id, member_code AS "smartId", name, phone, seat_id AS "seatId", shift_id AS "shiftId", status::text AS status
         FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND admission_group_id = $3::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC`;

export const SQL_QUERY_3 = `SELECT id, seat_code, zone_label, status::text AS status
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = ANY($3::uuid[]) AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_LOCK_LOCKERS = `SELECT id, status::text AS status
         FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = ANY($3::uuid[]) AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_CHECK_BLACKLIST_BATCH = `SELECT id::text AS id
         FROM public.admin_blacklist_entries
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status::text = 'BLACKLISTED'
          AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
          AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
          AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = ANY($3::text[])
        LIMIT 1`;

export const SQL_CHECK_SHIFTS = `SELECT id, name, COALESCE(monthly_price_minor, 0)::bigint::text AS monthly_price_minor
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = ANY($3::uuid[]) AND active = true AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_QUERY_4 = `INSERT INTO public.manager_admission_groups (
        id, library_id, branch_id, group_name, organization_name, coordinator_name,
        coordinator_phone, plan_id, member_count, discount_minor, total_fee_minor, currency, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
        $7, $8::uuid, $9, $10::bigint, $11::bigint, $12, 'COMPLETED'::public.manager_admission_groups_status_enum
      )
      RETURNING id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
                plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status::text AS status,
                created_at::text`;

export const SQL_QUERY_5 = `INSERT INTO public.admin_members (
          id, library_id, branch_id, member_code, name, email, phone,
          plan_id, shift_id, seat_id, locker_id, status, fee_status,
          join_date, expiry_date, total_paid_minor, due_fee_minor, currency, admission_group_id,
          gender, dob, department, address, parent_phone, blood_group, guardian_name
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
          $8::uuid, $9::uuid, $10::uuid, $11::uuid,
          'ACTIVE'::public.admin_members_status_enum, $17::public.admin_members_fee_status_enum,
          $12::date, $13::date, $14::bigint, $18::bigint, $15, $16::uuid,
          $19, $20::date, $21, $22, $23, $24, $25
        )`;

export const SQL_OCCUPY_SEAT = `UPDATE public.admin_seats
          SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`;

export const SQL_OCCUPY_LOCKER = `UPDATE public.admin_lockers
          SET status = 'OCCUPIED'::public.admin_lockers_status_enum,
              allotted_member_id = $4::uuid, allotted_date = $5::date, expiry_date = $6::date,
              allotted_by_staff_id = $7::uuid, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`;

export const SQL_INSERT_SEAT_HISTORY = `INSERT INTO public.manager_seat_allocation_history (
          id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'Group Admission',
          'ACTIVE'::public.manager_seat_allocation_history_status_enum
        )`;

export const SQL_QUERY_6 = `INSERT INTO public.manager_member_subscriptions (
          id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
          base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date,
          $9::bigint, $11::bigint, $12::bigint, $13::bigint, $14::bigint, $10, 'ACTIVE'::public.manager_member_subscriptions_status_enum
        )`;

export const SQL_QUERY_7 = `INSERT INTO public.admin_payments (
          id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
          late_fee_minor, currency, mode, received_by, status, remark
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint,
          0, $8, $9::public.admin_payments_mode_enum, $10, $12::public.admin_payments_status_enum, $11
        )`;
