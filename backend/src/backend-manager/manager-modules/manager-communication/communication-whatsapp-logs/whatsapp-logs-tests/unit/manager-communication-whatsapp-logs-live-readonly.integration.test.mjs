// RESPONSIBILITY: Read-only live PostgreSQL schema and query compatibility test for communication-whatsapp-logs.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('communication-whatsapp-logs live read-only PG verification', () => {
  it('verifies admin_whatsapp_logs enum/columns and runs read queries inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      const enumRes = await client.query(`
        SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
        FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
        WHERE t.typname = 'admin_whatsapp_logs_status_enum'
      `);
      assert.deepEqual(enumRes.rows[0]?.labels, ['QUEUED', 'SENT', 'DELIVERED', 'FAILED']);

      const colRes = await client.query(`
        SELECT column_name, udt_name, character_maximum_length
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'admin_whatsapp_logs'
      `);
      const byName = new Map(colRes.rows.map((r) => [r.column_name, r]));
      assert.equal(byName.get('recipient_phone')?.character_maximum_length, 32);
      assert.equal(byName.get('message_type')?.character_maximum_length, 32);
      assert.equal(byName.get('dispatch_mode')?.character_maximum_length, 32);
      assert.equal(byName.get('error_message')?.character_maximum_length, 255);
      assert.equal(byName.get('provider_message_id')?.character_maximum_length, 128);
      assert.equal(byName.get('revision')?.udt_name, 'int4');

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS total
           FROM public.admin_whatsapp_logs w
           LEFT JOIN public.admin_members m
             ON m.id = w.member_id AND m.library_id = w.library_id AND m.branch_id = w.branch_id AND m.deleted_at IS NULL
          WHERE w.library_id = $1::uuid AND w.deleted_at IS NULL AND w.status = $2::public.admin_whatsapp_logs_status_enum`,
        [ZERO_UUID, 'QUEUED'],
      );
      assert.equal(countRes.rows[0]?.total, 0);

      await client.query(
        `SELECT w.id, w.branch_id AS "branchId", w.member_id AS "memberId", m.name AS "studentName",
                w.template_id AS "templateId", w.recipient_phone AS "recipientPhone", w.status::text AS status,
                w.message_type AS "messageType", w.dispatch_mode AS "dispatchMode", w.message_content AS "messageContent",
                w.error_message AS "errorMessage", w.provider_message_id AS "providerMessageId", w.revision,
                w.created_at::text AS "createdAt"
           FROM public.admin_whatsapp_logs w
           LEFT JOIN public.admin_members m
             ON m.id = w.member_id AND m.library_id = w.library_id AND m.branch_id = w.branch_id AND m.deleted_at IS NULL
          WHERE w.library_id = $1::uuid AND w.deleted_at IS NULL
          ORDER BY w.created_at DESC, w.id DESC
          LIMIT $2::int OFFSET $3::int`,
        [ZERO_UUID, 25, 0],
      );

      await client.query(
        `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
           FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [ZERO_UUID],
      );
      await client.query(
        `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [ZERO_UUID, ZERO_UUID],
      );
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
