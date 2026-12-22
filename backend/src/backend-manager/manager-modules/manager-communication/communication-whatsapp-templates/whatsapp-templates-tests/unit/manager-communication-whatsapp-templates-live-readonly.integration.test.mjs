// RESPONSIBILITY: Read-only live PostgreSQL schema and query compatibility test for communication-whatsapp-templates.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('communication-whatsapp-templates live read-only PG verification', () => {
  it('verifies admin_whatsapp_templates enum/columns and runs read queries inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      const enumRes = await client.query(`
        SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
        FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
        WHERE t.typname = 'admin_whatsapp_templates_dispatch_mode_enum'
      `);
      assert.deepEqual(enumRes.rows[0]?.labels, ['AUTO_API_SINGLE', 'MANUAL_FREE_WEB']);

      const colRes = await client.query(`
        SELECT column_name, udt_name, character_maximum_length
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'admin_whatsapp_templates'
      `);
      const byName = new Map(colRes.rows.map((r) => [r.column_name, r]));
      assert.equal(byName.get('template_key')?.character_maximum_length, 64);
      assert.equal(byName.get('title')?.character_maximum_length, 120);
      assert.equal(byName.get('category')?.character_maximum_length, 64);
      assert.equal(byName.get('revision')?.udt_name, 'int4');

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_whatsapp_templates WHERE library_id = $1::uuid AND deleted_at IS NULL`,
        [ZERO_UUID],
      );
      assert.equal(countRes.rows[0]?.total, 0);

      await client.query(
        `SELECT id, template_key AS "templateKey", title, category, icon, body, trigger_event AS "triggerEvent",
                dispatch_mode::text AS "dispatchMode", revision
           FROM public.admin_whatsapp_templates
          WHERE library_id = $1::uuid AND deleted_at IS NULL
          ORDER BY title ASC, id ASC
          LIMIT $2::int OFFSET $3::int`,
        [ZERO_UUID, 25, 0],
      );

      await client.query(`SELECT 'MANUAL_FREE_WEB'::public.admin_whatsapp_templates_dispatch_mode_enum AS dm`);
      await client.query(`SELECT 'QUEUED'::public.admin_whatsapp_logs_status_enum AS st`);
      await client.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [ZERO_UUID],
      );
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
