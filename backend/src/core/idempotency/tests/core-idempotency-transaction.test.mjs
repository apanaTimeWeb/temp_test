// RESPONSIBILITY: Shared platform idempotency transaction behavior with mock DB; not PostgreSQL concurrency proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CoreIdempotencyTransactionRepository} from '../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',K='33333333-3333-4333-8333-333333333333';
const identity={actorId:A,scopeKey:B,operation:'billing.invoice.draft.create',key:K,fingerprint:'a'.repeat(64)};
function fixture(hooks={}){
 let record=null,transactions=0,workCalls=0;
 const source={isInitialized:true,options:{type:'postgres'},async query(){return [{name:'master_test'}]},async transaction(isolation,fn){
  transactions++;assert.equal(isolation,'READ COMMITTED');const before=record?structuredClone(record):null;
  try{return await fn({async query(sql,args){
   hooks.before?.(sql,args);
   if(sql.startsWith('SELECT current_database'))return hooks.databaseRows??[{name:'master_test'}];
   if(sql.startsWith('INSERT INTO')){if(record)return [];record={id:args[0],request_fingerprint:args[5],status:'PENDING',response_payload:null};return hooks.inserted??[{id:record.id}]}
   if(sql.startsWith('SELECT id,request_fingerprint'))return hooks.selected??(record?[record]:[]);
   if(sql.startsWith('WITH done AS')){record.status='COMPLETED';record.response_payload=JSON.parse(args[0]);return hooks.changed??[{id:record.id}]}
   throw Error('Unexpected SQL');
  }});}catch(e){record=before;throw e}
 }};
 return {source,work:async()=>{workCalls++;return {id:A,revision:0}},get record(){return record},get transactions(){return transactions},get workCalls(){return workCalls}};
}
test('same retry identity replays resource; changed fingerprint fails without writing',async()=>{
 const f=fixture(),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');
 assert.deepEqual(await r.run(identity,f.work),{id:A,revision:0});
 assert.deepEqual(await r.run(identity,f.work),{id:A,revision:0});
 assert.equal(f.workCalls,1);assert.equal(f.record.status,'COMPLETED');
 await assert.rejects(r.run({...identity,fingerprint:'b'.repeat(64)},f.work),/FINGERPRINT_CONFLICT/);assert.equal(f.workCalls,1);
});
test('failed work rolls back idempotency reservation and can retry',async()=>{
 const f=fixture(),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');
 await assert.rejects(r.run(identity,async()=>{throw Error('fixture write failure')}),/fixture write failure/);
 assert.equal(f.record,null);assert.deepEqual(await r.run(identity,f.work),{id:A,revision:0});
});
test('reject wrong database and noncanonical scope before work',async()=>{
 const f=fixture();await assert.rejects(CoreIdempotencyTransactionRepository.bind(f.source,'other_db'),/IDENTITY_MISMATCH/);
 const r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');
 await assert.rejects(r.run({...identity,scopeKey:'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA'},f.work),/INPUT_INVALID/);
 assert.equal(f.transactions,0);
});
test('identity snapshot cannot be changed during asynchronous transaction',async()=>{
 const mutable={...identity};const f=fixture({before(sql,args){if(sql.startsWith('SELECT current_database')){mutable.fingerprint='b'.repeat(64);mutable.operation='other.operation';mutable.scopeKey=A;}if(sql.startsWith('INSERT INTO'))assert.deepEqual(args.slice(1),[A,B,identity.operation,K,identity.fingerprint]);}});
 const r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');assert.deepEqual(await r.run(mutable,f.work),{id:A,revision:0});assert.equal(f.record.request_fingerprint,identity.fingerprint);
});
test('malformed and coercible identity fields denied before opening transaction',async()=>{
 const f=fixture(),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');
 for(const bad of [null,{}, {...identity,key:{toString:()=>K}},{...identity,operation:{toString:()=>identity.operation}},{...identity,fingerprint:{toString:()=>identity.fingerprint}}])await assert.rejects(r.run(bad,f.work),/INPUT_INVALID/);
 assert.equal(f.transactions,0);
});
test('wrong database result multiplicity aborts before reservation',async()=>{
 const f=fixture({databaseRows:[{name:'master_test'},{name:'other_db'}]}),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');await assert.rejects(r.run(identity,f.work),/IDENTITY_MISMATCH/);assert.equal(f.record,null);assert.equal(f.workCalls,0);
});
test('wrong reservation or selected identity rejects and rolls back',async()=>{
 for(const hooks of [{inserted:[{id:A}]},{selected:[{id:A,request_fingerprint:identity.fingerprint,status:'PENDING',response_payload:null}]}]){const f=fixture(hooks),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');await assert.rejects(r.run(identity,f.work),/RECORD_INVALID/);assert.equal(f.record,null);assert.equal(f.workCalls,0);}
});
test('wrong completion identity aborts transaction rather than returning success',async()=>{
 const f=fixture({changed:[{id:B}]}),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');await assert.rejects(r.run(identity,f.work),/COMPLETION_FAILED/);assert.equal(f.record,null);
});
test('invalid result revisions abort; replay strips extraneous response data',async()=>{
 const f=fixture(),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');for(const revision of [-1,2147483648,NaN,'1']){await assert.rejects(r.run(identity,async()=>({id:A,revision})),/RESULT_INVALID/);assert.equal(f.record,null);}
 const result=await r.run(identity,async()=>({id:A,revision:2147483647,secret:'not persisted'}));assert.deepEqual(result,{id:A,revision:2147483647});assert.ok(Object.isFrozen(result));assert.deepEqual(f.record.response_payload,result);
});
test('corrupt completed replay cannot execute new work',async()=>{
 const f=fixture(),r=await CoreIdempotencyTransactionRepository.bind(f.source,'master_test');await r.run(identity,f.work);f.record.response_payload={id:A,revision:2147483648};await assert.rejects(r.run(identity,f.work),/RESULT_INVALID/);assert.equal(f.workCalls,1);
});
