// RESPONSIBILITY: Superadmin module artifact for superadmin-import-migration-tenant-batch-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SuperadminImportMigrationTenantBatchReadRepository as Repository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-tenant-batch-read.repository.js';

const library = '00000000-0000-4000-8000-000000000001', batch = '00000000-0000-4000-8000-000000000002', actor = '00000000-0000-4000-8000-000000000003';
const other = '00000000-0000-4000-8000-000000000004';
const row = { id: batch, library_id: library, status: 'COMPLETED', total_records: 10, imported_records: 8, failed_records: 2, duplicate_records: 3, file_ref: 'private', error_artifact_ref: 'private' };
const grant = { actorId: actor, libraryId: library, batchId: batch };
function fixture(result: unknown = [row], auth: unknown = grant, db: unknown = [{name:'master_db'}]) {
  const calls: {sql:string; parameters?:unknown[]}[] = [], requests: unknown[][] = [];
  const source = { async query(sql: string, parameters?: unknown[]) { calls.push({sql,parameters}); return parameters ? result : db; } };
  const authority = { async authorize(l: string, b: string) { requests.push([l,b]); return auth; } };
  return { calls, requests, source, authority, bind: () => Repository.bind(source,'master_db',authority) };
}
test('bind rejects wrong database and invalid database name', async () => {
  const f = fixture([],grant,[{name:'tenant_db'}]); await assert.rejects(f.bind(),/DATABASE_MISMATCH/);
  await assert.rejects(Repository.bind(f.source,'invalid-name',f.authority),/DATABASE_INVALID/);
  assert.equal(f.calls.length,1);
});
test('valid read authorizes exact scope and selects only safe columns', async () => {
  const f = fixture(), r = await f.bind(), value = await r.read(library,batch);
  assert.deepEqual(f.requests,[[library,batch]]); assert.deepEqual(f.calls[1].parameters,[batch,library,'master_db']);
  for (const predicate of ['id = $1::uuid','library_id = $2::uuid','current_database() = $3','deleted_at IS NULL','LIMIT 2']) assert.ok(f.calls[1].sql.includes(predicate));
  assert.doesNotMatch(f.calls[1].sql,/file_ref|artifact_ref|SELECT \*/);
  assert.deepEqual(value,{id:batch,libraryId:library,status:'COMPLETED',totalRecords:10,importedRecords:8,failedRecords:2,duplicateRecords:3});
  assert.ok(Object.isFrozen(value));
});
test('invalid input scope never reaches authority or data query', async () => {
  const f = fixture(), r = await f.bind(); await assert.rejects(r.read('bad',batch),/SCOPE_INVALID/);
  assert.equal(f.calls.length,1); assert.equal(f.requests.length,0);
});
test('absent, wrong-record or wrong-tenant grants fail before data SQL', async () => {
  for (const a of [null,{...grant,libraryId:other},{...grant,batchId:other},{...grant,actorId:'bad'}]) {
    const f = fixture([row],a), r = await f.bind(); await assert.rejects(r.read(library,batch),/READ_FORBIDDEN/); assert.equal(f.calls.length,1);
  }
});
test('missing is null, duplicate or malformed result set is rejected', async () => {
  const f = fixture([]); assert.equal(await (await f.bind()).read(library,batch),null);
  for (const result of [[row,row],{}]) { const x = fixture(result); await assert.rejects((await x.bind()).read(library,batch),/ROW_AMBIGUOUS/); }
});
test('rejects cross-scope, invalid state and corrupt count metadata', async () => {
  for (const r of [{...row,id:other},{...row,library_id:other},{...row,status:'UNKNOWN'},{...row,imported_records:11},{...row,failed_records:-1},{...row,duplicate_records:'3'},{...row,total_records:2147483648}]) {
    const f = fixture([r]); await assert.rejects((await f.bind()).read(library,batch),/ROW_INVALID/);
  }
});
test('accessor-backed grants and row fields fail without invoking getter', async () => {
  let called = false; const g = {...grant}, bad = {...row};
  Object.defineProperty(g,'actorId',{get(){called=true;return actor;}});
  Object.defineProperty(bad,'total_records',{get(){called=true;return 10;}});
  const a = fixture([row],g), b = fixture([bad]);
  await assert.rejects((await a.bind()).read(library,batch),/READ_FORBIDDEN/);
  await assert.rejects((await b.bind()).read(library,batch),/ROW_INVALID/);
  assert.equal(called,false);
});
