// RESPONSIBILITY: Shared platform idempotency transaction behavior with mock DB; not PostgreSQL concurrency proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CoreIdempotencyTransactionRepository} from '../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',K='33333333-3333-4333-8333-333333333333';
const identity={actorId:A,scopeKey:B,operation:'billing.invoice.draft.create',key:K,fingerprint:'a'.repeat(64)};
function fixture(){
 let record=null,transactions=0,workCalls=0;
 const source={isInitialized:true,options:{type:'postgres'},async query(){return [{name:'master_test'}]},async transaction(isolation,fn){
  transactions++;assert.equal(isolation,'READ COMMITTED');const before=record?structuredClone(record):null;
  try{return await fn({async query(sql,args){
   if(sql.startsWith('SELECT current_database'))return [{name:'master_test'}];
   if(sql.startsWith('INSERT INTO')){if(record)return [];record={id:args[0],request_fingerprint:args[5],status:'PENDING',response_payload:null};return [{id:record.id}]}
   if(sql.startsWith('SELECT id,request_fingerprint'))return record?[record]:[];
   if(sql.startsWith('WITH done AS')){record.status='COMPLETED';record.response_payload=JSON.parse(args[0]);return [{id:record.id}]}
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
