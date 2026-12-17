// RESPONSIBILITY: Static SQL constants extracted for Rule 75 compliance.
// FLOW: ManagerMembersNewAdmissionRepository -> manager-members-new-admission-sql.constants.ts

export const SQL_QUERY_1 = `SELECT id, status, seat_code
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`;

export const SQL_QUERY_2 = `SELECT id, status
           FROM public.admin_lockers
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
          FOR UPDATE`;

export const SQL_QUERY_3 = `INSERT INTO public.admin_members (
        id, library_id, branch_id, member_code, name, email, phone,
        plan_id, shift_id, seat_id, locker_id, status, fee_status,
        join_date, expiry_date, total_paid_minor, due_fee_minor, currency,
        category, department, address, dob, gender, parent_phone, parent_email,
        referred_by_member_id, admission_group_id, documents, enquiry_id
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::uuid, $9::uuid, $10::uuid, $11::uuid, 'ACTIVE', $12,
        $13::date, $14::date, $15::bigint, $16::bigint, $17,
        $18, $19, $20, $21::date, $22, $23, $24,
        $25::uuid, $26::uuid, $27::jsonb, $28::uuid
      )
      RETURNING id, member_code, name, phone, email, branch_id, shift_id, seat_id, locker_id,
                plan_id, status, fee_status, join_date::text, expiry_date::text,
                total_paid_minor::text, due_fee_minor::text, currency`;

export const SQL_QUERY_4 = `INSERT INTO public.manager_member_subscriptions (
        id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, $10::bigint, $11::bigint, $12::bigint, $13::bigint, $14, 'ACTIVE')`;

export const SQL_QUERY_5 = `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, 0, $9, $10, 'PAID', 'New admission fee')`;
