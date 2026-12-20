// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager assets-register SQL queries and enum casts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ID = '33333333-3333-4333-8333-333333333333';

test('manager assets-register SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const listed = await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", asset_code AS "assetCode", name, category,
              location_within_branch AS "locationWithinBranch", purchase_date::text AS "purchaseDate",
              purchase_cost_minor::text AS "purchaseCostMinor", current_book_value_minor::text AS "currentBookValueMinor",
              currency, vendor_name AS "vendorName", warranty_expiry_date::text AS "warrantyExpiryDate",
              amc_status::text AS "amcStatus", status::text AS status, serial_number AS "serialNumber", notes
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status::text = $3::text AND deleted_at IS NULL
        ORDER BY created_at DESC, id DESC
        LIMIT $4::int OFFSET $5::int`,
      [LIB_ID, BRANCH_ID, 'OPERATIONAL', 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT 1 AS found FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [LIB_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [LIB_ID],
    );
    await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", name, status::text AS status
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [LIB_ID, ID, BRANCH_ID],
    );
    await client.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         'Asia/Kolkata'::text
       ))::date::text AS "businessDate"`,
      [LIB_ID],
    );

    // Verify exact live PostgreSQL enum casts used by write repository
    await client.query(`SELECT 'NONE'::public.admin_assets_amc_status_enum, 'OPERATIONAL'::public.admin_assets_status_enum, 'UNDER_REPAIR'::public.admin_assets_status_enum`);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
