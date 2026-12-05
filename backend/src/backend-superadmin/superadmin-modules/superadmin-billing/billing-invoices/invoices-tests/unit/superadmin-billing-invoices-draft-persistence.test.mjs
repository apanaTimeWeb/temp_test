// RESPONSIBILITY: Owner-local compiled source tests using mocked transaction/authorization ports.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SuperadminBillingInvoicesDraftCreateService} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-draft-create.service.js';
import {SuperadminBillingInvoicesWriteRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.js';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',K='33333333-3333-4333-8333-333333333333';
const d={currency:'INR',subtotalMinor:'100',discountMinor:'0',taxMinor:'0',amountMinor:'100',cgstMinor:null,sgstMinor:null,igstMinor:null,lines:[{description:'Draft service',quantity:'1',unitRateMinor:'100',lineAmountMinor:'100',currency:'INR'}]};
function fixture(){
 const calls=[];
 const manager={queryRunner:{isTransactionActive:true},async query(sql,args){calls.push({sql,args});if(sql.startsWith('SELECT id FROM public.libraries')||sql.startsWith('SELECT id FROM public.superadmin_saas_subscriptions'))return [{id:A}];if(sql.startsWith('SELECT count'))return [{count:1,total:'100'}];return [];}};
 const auth={async authorize(libraryId){return {actorId:B,libraryId}},async supportsCurrency(c){return c==='INR'}};
 const retry={async run(i,fn){calls.push({identity:i});return fn(manager)}};
 return {calls,manager,auth,retry,service:new SuperadminBillingInvoicesDraftCreateService(auth,retry,new SuperadminBillingInvoicesWriteRepository())};
}
test('validated aggregate uses one retry transaction and binds each item to library and invoice',async()=>{
 const f=fixture();const result=await f.service.create(A,null,K,d);
 assert.equal(result.revision,0);assert.match(result.id,/^[0-9a-f-]{36}$/);
 const [retry,library,header,item,sum]=f.calls;
 assert.equal(retry.identity.scopeKey,A);assert.equal(retry.identity.actorId,B);assert.match(retry.identity.fingerprint,/^[a-f0-9]{64}$/);
 assert.deepEqual(library.args,[A]);assert.equal(header.args[0],result.id);assert.equal(header.args[1],A);assert.equal(item.args[1],result.id);assert.equal(item.args[2],A);assert.deepEqual(sum.args,[result.id,A,'INR']);
 assert.ok(!header.sql.includes('payment_status')&&!header.sql.includes('issued_at'));
});
test('reject wrong scope, non-v4 key, unsupported currency, and bad totals before persistence',async()=>{
 const f=fixture();f.auth.authorize=async()=>({actorId:B,libraryId:B});
 await assert.rejects(f.service.create(A,null,K,d),/FORBIDDEN/);assert.equal(f.calls.length,0);
 f.auth.authorize=async()=>({actorId:B,libraryId:A});await assert.rejects(f.service.create(A,null,'not-a-key',d),/INPUT_INVALID/);
 f.auth.supportsCurrency=async()=>false;await assert.rejects(f.service.create(A,null,K,d),/CURRENCY_UNSUPPORTED/);
 await assert.rejects(f.service.create(A,null,K,{...d,amountMinor:'99'}),/Invalid invoice draft field/);assert.equal(f.calls.length,0);
});
test('nontransactional writer and mismatched line sum fail closed',async()=>{
 const f=fixture();const repo=new SuperadminBillingInvoicesWriteRepository();
 f.manager.queryRunner.isTransactionActive=false;await assert.rejects(repo.insert(f.manager,A,null,d),/SCOPE_INVALID/);assert.equal(f.calls.length,0);
 f.manager.queryRunner.isTransactionActive=true;const old=f.manager.query;f.manager.query=async(sql,args)=>sql.startsWith('SELECT count')?[{count:1,total:'99'}]:old(sql,args);
 await assert.rejects(f.service.create(A,null,K,d),/AGGREGATE_MISMATCH/);
});
test('fingerprint stable for same input and differs when the draft changes',async()=>{
 const f=fixture();await f.service.create(A,null,K,d);await f.service.create(A,null,K,d);await f.service.create(A,null,K,{...d,lines:[{...d.lines[0],description:'Different'}]});
 const keys=f.calls.filter(c=>c.identity).map(c=>c.identity.fingerprint);assert.equal(keys[0],keys[1]);assert.notEqual(keys[0],keys[2]);
});

test('draft and actor are snapshotted before asynchronous host calls',async()=>{
 const f=fixture(),input=structuredClone(d),scope={actorId:B,libraryId:A};
 f.auth.authorize=async()=>{input.lines[0].description='changed';return scope;};
 f.auth.supportsCurrency=async()=>{scope.actorId=A;return true;};
 await f.service.create(A,null,K,input);
 assert.equal(f.calls[0].identity.actorId,B);
 assert.equal(f.calls[3].args[3],d.lines[0].description);
});
test('direct writer snapshots before SQL and validates returned identities',async()=>{
 const f=fixture(),input=structuredClone(d),repo=new SuperadminBillingInvoicesWriteRepository(),query=f.manager.query.bind(f.manager);
 f.manager.query=async(sql,args)=>{if(sql.startsWith('SELECT id FROM public.libraries'))input.lines[0].description='changed';return query(sql,args);};
 await repo.insert(f.manager,A,null,input);
 assert.equal(f.calls[2].args[3],d.lines[0].description);
 const g=fixture();g.manager.query=async()=>[{id:B}];await assert.rejects(repo.insert(g.manager,A,null,d),/LIBRARY_UNAVAILABLE/);
 const h=fixture();await assert.rejects(repo.insert(h.manager,A,B,d),/SUBSCRIPTION_UNAVAILABLE/);
});
test('currency permission and transaction flag require literal true',async()=>{
 const f=fixture();f.auth.supportsCurrency=async()=> 'yes';await assert.rejects(f.service.create(A,null,K,d),/CURRENCY_UNSUPPORTED/);assert.equal(f.calls.length,0);
 f.manager.queryRunner.isTransactionActive='yes';await assert.rejects(new SuperadminBillingInvoicesWriteRepository().insert(f.manager,A,null,d),/SCOPE_INVALID/);
});
test('non-string IDs, malformed lines and excessive raw description fail closed',async()=>{
 const f=fixture();await assert.rejects(f.service.create({toString:()=>A},null,K,d),/INPUT_INVALID/);
 await assert.rejects(f.service.create(A,null,{toString:()=>K},d),/INPUT_INVALID/);
 await assert.rejects(f.service.create(A,null,K,{...d,lines:[null]}),/Invalid invoice draft field: line/);
 await assert.rejects(f.service.create(A,null,K,{...d,lines:[{...d.lines[0],description:' '.repeat(501)+'x'}]}),/Invalid invoice draft field: description/);
 assert.equal(f.calls.length,0);
});
