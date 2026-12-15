// RESPONSIBILITY: Static SQL constants extracted for Rule 75 compliance.
// FLOW: AdminAssetsRegisterRepositoryBase -> admin-assets-register-base-sql.constants.ts

export const SQL_QUERY_1 = `
      SELECT a.*, b.name AS branch_name
        FROM public.admin_assets a
        LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
       WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL
    `;

export const SQL_QUERY_2 = `SELECT a.*, b.name AS branch_name
         FROM public.admin_assets a
         LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
        WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND ($3::uuid IS NULL OR a.branch_id = $3::uuid) AND a.deleted_at IS NULL`;

export const SQL_QUERY_3 = `INSERT INTO public.admin_assets (
        library_id, branch_id, asset_code, name, category, location_within_branch,
        purchase_date, purchase_cost_minor, current_book_value_minor, currency,
        vendor_name, vendor_contact, warranty_expiry_date, amc_status,
        amc_vendor_name, amc_vendor_contact, amc_expiry_date,
        last_service_date, next_scheduled_service_date, status, serial_number, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3, $4, $5, $6,
        $7::date, $8::bigint, $9::bigint, $10,
        $11, $12, $13::date, $14,
        $15, $16, $17::date,
        $18::date, $19::date, $20, $21, $22
      ) RETURNING *, COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`;
