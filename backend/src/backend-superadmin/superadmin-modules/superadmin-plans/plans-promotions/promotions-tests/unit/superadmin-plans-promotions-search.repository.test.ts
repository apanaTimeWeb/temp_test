// RESPONSIBILITY: Unit tests for hardened owner-local promotions search repository using SQL doubles.
import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminPlansPromotionsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-search.repository.js';

const database = 'master_test';
const row = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'PROMO20',
  description: 'Launch offer',
  active: true,
  discount_kind: 'PERCENT',
  discount_amount_minor: null,
  currency: null,
  discount_percent: '20.0000',
  expires_at: new Date('2030-01-01T00:00:00.000Z'),
  max_uses: 100,
  applicable_plan_ids: null,
  revision: 0,
};

function fixture(total = '1', rows: unknown[] = [row]) {
  const calls: [string, unknown[] | undefined][] = [];
  const q = {
    async query(sql: string, args?: unknown[]) {
      calls.push([sql, args]);
      if (sql.startsWith('SELECT current_database')) {
        return [{ database_name: database, read_only: 'on', isolation: 'repeatable read' }];
      }
      if (sql.startsWith('SELECT count(*)')) return [{ total }];
      return rows;
    },
  };
  return { repo: new SuperadminPlansPromotionsSearchRepository(database), q, calls };
}

test('promotions search repository maps explicit filters and allowlisted sorting safely', async () => {
  const f = fixture();
  const page = await f.repo.searchPage(f.q, {
    search: ' PROMO ',
    active: true,
    discountKind: 'PERCENT',
    sortBy: 'code',
    sortOrder: 'DESC',
    page: 1,
    limit: 10,
  });
  assert.equal(page.meta.total, 1);
  assert.deepEqual(f.calls[1][1], [database, '%PROMO%', true, 'PERCENT']);
  assert.match(f.calls[2][0], /ORDER BY code DESC, id ASC/);
  assert.match(f.calls[2][0], /deleted_at IS NULL/);
  assert.match(f.calls[2][0], /ILIKE \$2 ESCAPE '\\'/);
  assert.match(f.calls[2][0], /applicable_plan_ids/);

  const fEsc = fixture();
  await fEsc.repo.searchPage(fEsc.q, { search: '100%_\\SAVE' });
  assert.deepEqual(fEsc.calls[1][1], [database, '%100\\%\\_\\\\SAVE%', null, null]);
});

test('promotions search repository rejects unallowlisted sort, invalid filters, prototype keys, and getters before SQL', async () => {
  const f = fixture();
  const invalidInputs: unknown[] = [
    { sortBy: 'constructor' },
    { sortBy: '__proto__' },
    { sortBy: 'x;drop' },
    { sortOrder: 'desc' },
    { discountKind: 'INVALID' },
    { active: 'true' },
    { search: 123 },
    { search: 'x'.repeat(101) },
    { extra: 1 },
    Object.create({ sortBy: 'code' }),
    { get sortBy() { throw new Error('getter executed'); } },
  ];
  for (const input of invalidInputs) {
    await assert.rejects(f.repo.searchPage(f.q, input as never), /VALIDATION\.DTO\.FAILED/);
  }
  assert.equal(f.calls.length, 0);
});

test('promotions search repository rejects overflow count, mismatched page length, and duplicate IDs', async () => {
  for (const [total, rows] of [
    ['9007199254740992', []],
    ['2', [row]],
    ['2', [row, row]],
    ['0', [row]],
  ] as const) {
    const f = fixture(total, [...rows]);
    await assert.rejects(f.repo.searchPage(f.q, {}), /PROMOTIONS\.ROWS\.INVALID/);
  }
});
