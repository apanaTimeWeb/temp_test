// RESPONSIBILITY: Read-only live PostgreSQL verification of all 9 dashboard-reports SQL queries.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';

import {
  buildSqlQuery1,
  buildSqlQuery2,
  buildSqlQuery3,
  buildSqlQuery4,
  buildSqlQuery5,
  buildSqlQuery6,
  buildSqlQuery7,
  buildSqlQuery8,
  buildSqlQuery9,
} from '../../reports-repositories/manager-dashboard-reports-sql.helper.ts';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';
const START = '2026-12-01';
const END = '2026-12-21';

describe('dashboard-reports live read-only PG verification', () => {
  it('executes all 9 SQL builders against live PG inside BEGIN READ ONLY + ROLLBACK', async () => {
    const connectionString = process.env.DATABASE_URL || process.env.MASTER_DATABASE_URL;
    assert.ok(connectionString, 'DATABASE_URL or MASTER_DATABASE_URL is required');

    const client = new Client({ connectionString });
    await client.connect();
    await client.query('BEGIN READ ONLY');
    try {
      const q1 = await client.query(buildSqlQuery1(''), [ZERO_UUID, START, END]);
      assert.equal(q1.rows[0]?.total_students, 0);
      await client.query(buildSqlQuery2(''), [ZERO_UUID]);
      await client.query(buildSqlQuery3(''), [ZERO_UUID, START, END]);
      await client.query(buildSqlQuery4(''), [ZERO_UUID, START, END]);
      await client.query(buildSqlQuery5(''), [ZERO_UUID]);
      await client.query(buildSqlQuery6(''), [ZERO_UUID, START, END]);
      await client.query(buildSqlQuery7(''), [ZERO_UUID, START, END]);
      const q8 = await client.query(buildSqlQuery8(''), [ZERO_UUID]);
      assert.equal(q8.rows[0]?.total, 0);
      await client.query(buildSqlQuery9(''), [ZERO_UUID, START, END]);
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
