// RESPONSIBILITY: Read-only live PostgreSQL schema and query compatibility test for communication-notification-center.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('communication-notification-center live read-only PG verification', () => {
  it('executes real read queries and verifies admin_notifications enum/columns inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      const enumRes = await client.query(`
        SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
        FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
        WHERE t.typname = 'admin_notifications_priority_enum'
      `);
      assert.deepEqual(enumRes.rows[0]?.labels, ['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

      const colRes = await client.query(`
        SELECT column_name, udt_name, character_maximum_length
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'admin_notifications'
      `);
      const byName = new Map(colRes.rows.map((r) => [r.column_name, r]));
      assert.equal(byName.get('title')?.character_maximum_length, 160);
      assert.equal(byName.get('category')?.character_maximum_length, 64);
      assert.equal(byName.get('icon')?.character_maximum_length, 16);
      assert.equal(byName.get('revision')?.udt_name, 'int4');

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_notifications WHERE library_id = $1::uuid AND deleted_at IS NULL`,
        [ZERO_UUID],
      );
      assert.equal(countRes.rows[0]?.total, 0);

      await client.query(
        `SELECT id, branch_id AS "branchId", title, message, category, priority, icon, action_link AS "actionLink", is_read AS "isRead", revision, created_at::text AS "createdAt"
           FROM public.admin_notifications
          WHERE library_id = $1::uuid AND deleted_at IS NULL
          ORDER BY created_at DESC, id DESC
          LIMIT $2::int OFFSET $3::int`,
        [ZERO_UUID, 25, 0],
      );

      await client.query(
        `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, s.seat_code AS "seatCode", m.status
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
          ORDER BY m.name ASC, m.id ASC
          LIMIT $2::int`,
        [ZERO_UUID, 200],
      );

      await client.query(
        `SELECT t.id::text AS id, t.template_key AS "templateKey", t.title, t.category, t.icon, t.body, t.dispatch_mode AS "dispatchMode"
           FROM public.admin_whatsapp_templates t
          WHERE t.library_id = $1::uuid AND t.deleted_at IS NULL
          ORDER BY t.updated_at DESC, t.id DESC
          LIMIT $2::int`,
        [ZERO_UUID, 20],
      );

      await client.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [ZERO_UUID],
      );

      const castCheck = await client.query(`SELECT 'HIGH'::public.admin_notifications_priority_enum AS p`);
      assert.equal(castCheck.rows[0]?.p, 'HIGH');

      const auditCol = await client.query(`SELECT udt_name FROM information_schema.columns WHERE table_schema='public' AND table_name='audit_logs' AND column_name='resource_id'`);
      assert.equal(auditCol.rows[0]?.udt_name, 'text');
      const outboxCol = await client.query(`SELECT udt_name FROM information_schema.columns WHERE table_schema='public' AND table_name='outbox_events' AND column_name='aggregate_id'`);
      assert.equal(outboxCol.rows[0]?.udt_name, 'uuid');
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
