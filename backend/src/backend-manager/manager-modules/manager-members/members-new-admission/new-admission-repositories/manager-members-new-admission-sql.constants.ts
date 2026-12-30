// RESPONSIBILITY: Parameterized SQL constants with explicit PG enum casts and revision bumps.
// FLOW: repositories -> manager-members-new-admission-sql.constants.ts

export const SQL_QUERY_1 = `SELECT id, status::text AS status, seat_code, zone_label
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_QUERY_2 = `SELECT id, status::text AS status, monthly_rent_minor::bigint::text AS monthly_rent_minor
           FROM public.admin_lockers
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
          FOR UPDATE`;

export const SQL_CHECK_SHIFT = `SELECT id, name, start_time, end_time, COALESCE(monthly_price_minor, 0)::bigint::text AS monthly_price_minor FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
          AND active = true AND deleted_at IS NULL LIMIT 1 FOR UPDATE`;

export const SQL_CHECK_ENQUIRY = `SELECT id, branch_id, status::text AS status FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`;

export const SQL_QUERY_3 = `INSERT INTO public.admin_members (
        id, library_id, branch_id, member_code, name, email, phone,
        plan_id, shift_id, seat_id, locker_id, status, fee_status,
        join_date, expiry_date, total_paid_minor, due_fee_minor, currency,
        category, department, address, dob, gender, guardian_name, parent_phone, parent_email,
        referred_by_member_id, admission_group_id, documents, enquiry_id,
        blood_group, medical_issues, disability, additional_shift_ids
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::uuid, $9::uuid, $10::uuid, $11::uuid,
        'ACTIVE'::public.admin_members_status_enum, $12::public.admin_members_fee_status_enum,
        $13::date, $14::date, $15::bigint, $16::bigint, $17,
        $18, $19, $20, $21::date, $22, $29, $23, $24,
        $25::uuid, $26::uuid, $27::jsonb, $28::uuid,
        $30, $31, $32, $33::uuid[]
      )
      RETURNING id, member_code, name, phone, email, branch_id, shift_id, seat_id, locker_id,
                plan_id, status::text AS status, fee_status::text AS fee_status,
                join_date::text AS join_date, expiry_date::text AS expiry_date,
                total_paid_minor::text, due_fee_minor::text, currency`;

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
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'New Admission',
        'ACTIVE'::public.manager_seat_allocation_history_status_enum
      )`;

export const SQL_QUERY_4 = `INSERT INTO public.manager_member_subscriptions (
        id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date,
        $9::bigint, $10::bigint, $11::bigint, $12::bigint, $13::bigint, $14,
        'ACTIVE'::public.manager_member_subscriptions_status_enum
      )`;

export const SQL_QUERY_5 = `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, received_by, status, remark
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint,
        0, $9, $10::public.admin_payments_mode_enum, $11, $12::public.admin_payments_status_enum, COALESCE(NULLIF($13, ''), 'New admission fee')
      )`;

export const SQL_INSERT_DEPOSIT = `INSERT INTO public.admin_security_deposits (
        id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor,
        currency, mode, collected_by, collected_date, seat_code, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0,
        $6, $10, $7, $8::date, $9, 'HELD'::public.admin_security_deposits_status_enum
      )`;

export const SQL_INSERT_PROMISE = `INSERT INTO public.manager_payment_promises (
        id, library_id, branch_id, member_id, promised_amount_minor, currency, expected_date, status, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date,
        'PENDING'::public.manager_payment_promises_status_enum, $8
      )`;

export const SQL_CONVERT_ENQUIRY = `UPDATE public.admin_enquiries
        SET status = 'CONVERTED', converted_member_id = $4::uuid, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        AND status::text <> 'CONVERTED'`;
