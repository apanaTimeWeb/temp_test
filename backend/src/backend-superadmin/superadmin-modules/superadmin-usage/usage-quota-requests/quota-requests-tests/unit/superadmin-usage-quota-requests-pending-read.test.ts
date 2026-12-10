// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-pending-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminUsageQuotaRequestsPendingReadRepository} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-pending-read.repository.js';

const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const row={id:id(2),library_id:id(1),resource_type:'STORAGE',unit:'bytes',current_limit:'9007199254740993',requested_limit:'9223372036854775807',status:'PENDING',revision:2,submitted_by_id:id(3)};
const auth={actorId:id(4),libraryId:id(1),requestId:id(2)};
async function fixture(rows:unknown[],scope:typeof auth|null=auth){
  const calls:{sql:string;params?:unknown[]}[]=[];
  const source={query:async(sql:string,params?:unknown[])=>{calls.push({sql,params});return params?rows:[{name:'master_db'}];}};
  const repo=await SuperadminUsageQuotaRequestsPendingReadRepository.bind(source,'master_db',{authorize:async()=>scope});
  return {repo,calls};
}
test('scoped read preserves exact bigint limits',async()=>{const f=await fixture([row]);const r=await f.repo.readPending(id(1),id(2));assert.equal(r?.currentLimit,row.current_limit);assert.equal(r?.requestedLimit,row.requested_limit);assert.equal(r?.revision,2);assert.deepEqual(f.calls[1].params,[id(1),id(2),'master_db']);assert.match(f.calls[1].sql,/^SELECT/);assert.match(f.calls[1].sql,/current_database\(\)=\$3/);});
test('unauthorized requests do not query',async()=>{for(const s of [null,{...auth,requestId:id(20)},{...auth,libraryId:id(20)}]){const f=await fixture([row],s);await assert.rejects(f.repo.readPending(id(1),id(2)),/FORBIDDEN/);assert.equal(f.calls.length,1);}});
test('missing and duplicate rows distinguished',async()=>{const f=await fixture([]);assert.equal(await f.repo.readPending(id(1),id(2)),null);const g=await fixture([row,row]);await assert.rejects(g.repo.readPending(id(1),id(2)),/AMBIGUOUS/);});
test('nonpending, wrong scope or corrupt quantity rejects',async()=>{for(const r of [{...row,status:'APPROVED'},{...row,id:id(20)},{...row,library_id:id(20)},{...row,requested_limit:'9223372036854775808'},{...row,current_limit:row.requested_limit},{...row,revision:-1},{...row,unit:' '}]){const f=await fixture([r]);await assert.rejects(f.repo.readPending(id(1),id(2)),/ROW_INVALID/);}});
test('malformed request ID rejected before authorization or query',async()=>{const f=await fixture([row]);await assert.rejects(f.repo.readPending(id(1),'bad'),/SCOPE_INVALID/);assert.equal(f.calls.length,1);});
test('wrong database cannot bind',async()=>{await assert.rejects(SuperadminUsageQuotaRequestsPendingReadRepository.bind({query:async()=>[{name:'tenant_db'}]},'master_db',{authorize:async()=>auth}),/MISMATCH/);});

test('accessor and inherited quota rows reject without executing getters',async()=>{
  let invoked=false;
  const accessor={...row};
  Object.defineProperty(accessor,'requested_limit',{get:()=>{invoked=true;return row.requested_limit;}});
  for(const invalid of [accessor,Object.create(row)]){
    const f=await fixture([invalid]);await assert.rejects(f.repo.readPending(id(1),id(2)),/ROW_INVALID/);
  }
  assert.equal(invoked,false);
});
test('malformed authorization properties never permit a data query',async()=>{
  let invoked=false;
  const f=await fixture([row],{...auth,get requestId(){invoked=true;return id(2);}});
  await assert.rejects(f.repo.readPending(id(1),id(2)),/FORBIDDEN/);
  assert.equal(invoked,false);assert.equal(f.calls.length,1);
});
test('coercible database name rejects before querying',async()=>{
  await assert.rejects(SuperadminUsageQuotaRequestsPendingReadRepository.bind({query:async()=>{throw Error('unexpected query');}},['master_db'] as unknown as string,{authorize:async()=>auth}),/DATABASE_INVALID/);
});
