// RESPONSIBILITY: Live read-only PostgreSQL enum, width, and SQL check for members-id-card-generator (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersIdCardGenerator live read-only PG check', () => {
  it('verifies live enum, widths (card_number<=40, template_code<=40), no revision column, and branch-scoped SQL', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT column_name, udt_name, character_maximum_length
           FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'manager_member_id_cards'`,
      );
      const colMap = new Map(cols.rows.map((r) => [r.column_name, r]));
      assert.equal(colMap.get('status')?.udt_name, 'manager_member_id_cards_status_enum');
      assert.equal(colMap.get('card_number')?.character_maximum_length, 40);
      assert.equal(colMap.get('template_code')?.character_maximum_length, 40);
      assert.equal(colMap.get('qr_payload')?.character_maximum_length, 255);
      assert.equal(colMap.has('revision'), false);

      const cards = await client.query(
        `SELECT c.id, c.branch_id, c.member_id, m.name AS member_name, m.member_code, m.phone,
                sh.name AS shift_name, s.seat_code, c.card_number, c.qr_payload, c.template_code,
                c.issued_date::text AS issued_date, c.expiry_date::text AS expiry_date, c.print_count, c.status::text AS status
           FROM public.manager_member_id_cards c
           JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.branch_id = c.branch_id AND m.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = c.library_id AND sh.branch_id = c.branch_id AND sh.deleted_at IS NULL
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = c.library_id AND s.branch_id = c.branch_id AND s.deleted_at IS NULL
          WHERE c.library_id = $1::uuid AND c.branch_id = $2::uuid AND c.deleted_at IS NULL
          ORDER BY c.issued_date DESC, c.created_at DESC, c.id DESC
          LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, ZERO_UUID, 10, 0],
      );
      assert.equal(cards.rows.length, 0);

      const candidates = await client.query(
        `SELECT m.id, m.branch_id AS "branchId", COALESCE(sub.due_minor, 0)::bigint::text AS "dueMinor",
                idc.card_id AS "cardId", COALESCE(idc.print_count, 0)::int AS "printCount"
           FROM public.admin_members m
           LEFT JOIN LATERAL (
             SELECT sub_i.due_amount_minor AS due_minor FROM public.manager_member_subscriptions sub_i
              WHERE sub_i.library_id = m.library_id AND sub_i.branch_id = m.branch_id
                AND sub_i.member_id = m.id AND sub_i.deleted_at IS NULL
              ORDER BY sub_i.created_at DESC, sub_i.id DESC LIMIT 1
           ) sub ON true
           LEFT JOIN LATERAL (
             SELECT ic.id AS card_id, ic.print_count FROM public.manager_member_id_cards ic
              WHERE ic.library_id = m.library_id AND ic.branch_id = m.branch_id
                AND ic.member_id = m.id AND ic.deleted_at IS NULL
              ORDER BY ic.created_at DESC, ic.id DESC LIMIT 1
           ) idc ON true
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.deleted_at IS NULL
          ORDER BY m.name ASC, m.id ASC LIMIT 10`,
        [ZERO_UUID, ZERO_UUID],
      );
      assert.equal(candidates.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
