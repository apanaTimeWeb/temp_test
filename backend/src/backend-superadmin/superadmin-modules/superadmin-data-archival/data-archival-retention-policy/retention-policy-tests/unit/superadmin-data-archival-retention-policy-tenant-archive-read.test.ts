// RESPONSIBILITY: Superadmin module artifact for superadmin-data-archival-retention-policy-tenant-archive-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository as Repository} from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-repositories/superadmin-data-archival-retention-policy-tenant-archive-read.repository.js';

const library='00000000-0000-4000-8000-000000000001',record='00000000-0000-4000-8000-000000000002',actor='00000000-0000-4000-8000-000000000004';
const row={id:record,library_id:library,...{"entity_type":"CLOSED_PATRONS","storage_tier":"HOT_POSTGRES","size_bytes":"9007199254740993"},storage_ref:'must-not-leak'};
const scope={actorId:actor,libraryId:library,recordId:record};
async function setup(rows:unknown,grant:typeof scope|null=scope){
  const calls:{sql:string;params?:unknown[]}[]=[];
  const repo=await Repository.bind({query:async(sql,params)=>{calls.push({sql,params});return params?rows:[{name:'master_db'}];}},'master_db',{authorize:async()=>grant});
  return {repo,calls};
}
test('tenant projection uses exact parameterized scope and never leaks provider reference',async()=>{
  const f=await setup([row]);const r=await f.repo.read(library,record);assert.equal(r?.id,record);assert.equal(r?.libraryId,library);
  assert.equal(Object.hasOwn(r!,'storage_ref'),false);assert.equal(Object.hasOwn(r!,'storageRef'),false);assert.deepEqual(f.calls[1].params,[record,library,'master_db']);
  assert.match(f.calls[1].sql,/current_database\(\)=\$3/);assert.match(f.calls[1].sql,/library_id=\$2::uuid/);
});
test('malformed or denied scope never executes a data query',async()=>{
  const f=await setup([row],null);await assert.rejects(f.repo.read(library,record),/FORBIDDEN/);await assert.rejects(f.repo.read('bad',record),/SCOPE_INVALID/);assert.equal(f.calls.length,1);
});
test('wrong tenant, corrupted row or duplicate rows reject',async()=>{
  for(const r of [[{...row,library_id:actor}],[{...row,...{"entity_type":"UNKNOWN"}}],[row,row]]){const f=await setup(r);await assert.rejects(f.repo.read(library,record),/ROW_INVALID|ROW_AMBIGUOUS/);}
});
test('empty result returns null; accessor row is not trusted',async()=>{
  const f=await setup([]);assert.equal(await f.repo.read(library,record),null);
  const malformed={...row};let invoked=false;Object.defineProperty(malformed,'id',{get:()=>{invoked=true;return record;}});
  const g=await setup([malformed]);await assert.rejects(g.repo.read(library,record),/ROW_INVALID/);assert.equal(invoked,false);
});
