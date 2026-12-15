// RESPONSIBILITY: Static SQL constants extracted for Rule 75 compliance.
// FLOW: ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryMid -> manager-members-group-admission-sql.constants.ts

export const SQL_QUERY_1 = `SELECT g.id, g.branch_id, g.group_name, g.organization_name, g.coordinator_name, g.coordinator_phone,
              g.plan_id, g.member_count, g.discount_minor::text, g.total_fee_minor::text, g.currency, g.status,
              g.created_at::text,
              (SELECT sh.name
                 FROM public.admin_members am
                 JOIN public.admin_shifts sh ON sh.id = am.shift_id AND sh.library_id = g.library_id AND sh.deleted_at IS NULL
                WHERE am.library_id = g.library_id AND am.admission_group_id = g.id AND am.deleted_at IS NULL
                LIMIT 1) AS shift_name
         FROM public.manager_admission_groups g
        WHERE g.library_id = $1::uuid AND g.id = $2::uuid AND g.deleted_at IS NULL
        LIMIT 1`;

export const SQL_QUERY_2 = `SELECT id, member_code AS "smartId", name, phone, seat_id AS "seatId", shift_id AS "shiftId", status
         FROM public.admin_members
        WHERE library_id = $1::uuid AND admission_group_id = $2::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC`;

export const SQL_QUERY_3 = `SELECT id, status
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_QUERY_4 = `INSERT INTO public.manager_admission_groups (
        id, library_id, branch_id, group_name, organization_name, coordinator_name,
        coordinator_phone, plan_id, member_count, discount_minor, total_fee_minor, currency, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
        $7, $8::uuid, $9, $10::bigint, $11::bigint, $12, 'COMPLETED'
      )
      RETURNING id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
                plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status`;

export const SQL_QUERY_5 = `INSERT INTO public.admin_members (
          id, library_id, branch_id, member_code, name, email, phone,
          plan_id, shift_id, seat_id, locker_id, status, fee_status,
          join_date, expiry_date, total_paid_minor, due_fee_minor, currency, admission_group_id
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
          $8::uuid, $9::uuid, $10::uuid, $11::uuid, 'ACTIVE', 'PAID',
          $12::date, $13::date, $14::bigint, 0, $15, $16::uuid
        )`;

export const SQL_QUERY_6 = `INSERT INTO public.manager_member_subscriptions (
          id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
          base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, 0, $9::bigint, $9::bigint, 0, $10, 'ACTIVE')`;

export const SQL_QUERY_7 = `INSERT INTO public.admin_payments (
          id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
          late_fee_minor, currency, mode, status, remark
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, 'PAID', $10)`;
