// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager asset maintenance SQL queries and enum labels (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ID = '33333333-3333-4333-8333-333333333333';

test('manager assets-maintenance SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const listed = await client.query(
      `SELECT l.id::text AS id, l.branch_id::text AS "branchId", l.asset_id::text AS "assetId",
              a.asset_code AS "assetCode", a.name AS "assetName",
              a.location_within_branch AS "locationWithinBranch",
              l.expense_id::text AS "expenseId", l.issue,
              l.reported_date::text AS "reportedDate", l.scheduled_date::text AS "scheduledDate",
              l.completed_date::text AS "completedDate", l.vendor_name AS "vendorName",
              l.cost_minor::text AS "costMinor", l.currency, l.status::text AS status
         FROM public.manager_asset_maintenance_logs l
         JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id AND a.deleted_at IS NULL
        WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.status::text = $3::text AND l.deleted_at IS NULL
        ORDER BY l.reported_date DESC, l.created_at DESC, l.id DESC
        LIMIT $4::int OFFSET $5::int`,
      [LIB_ID, BRANCH_ID, 'PENDING', 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT id::text AS id, name, category, location_within_branch AS "locationWithinBranch", status::text AS status
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        ORDER BY name ASC, id ASC LIMIT 200`,
      [LIB_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", status::text AS status
         FROM public.manager_asset_maintenance_logs
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [LIB_ID, ID, BRANCH_ID],
    );

    // Verify exact live PostgreSQL enum casts used by write repository
    await client.query(`SELECT 'UNDER_REPAIR'::public.admin_assets_status_enum, 'OPERATIONAL'::public.admin_assets_status_enum`);
    await client.query(`SELECT 'PENDING'::public.manager_asset_maintenance_logs_status_enum, 'IN_PROGRESS'::public.manager_asset_maintenance_logs_status_enum, 'COMPLETED'::public.manager_asset_maintenance_logs_status_enum`);
    await client.query(`SELECT 'CASH'::public.admin_expenses_mode_enum, 'PENDING_APPROVAL'::public.admin_expenses_status_enum`);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
