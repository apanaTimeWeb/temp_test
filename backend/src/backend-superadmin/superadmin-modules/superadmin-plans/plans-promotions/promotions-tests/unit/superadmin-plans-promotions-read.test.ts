// RESPONSIBILITY: Superadmin module artifact for superadmin-plans-promotions-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {mapPromotion,page,validatePromotionDraft,preparePromotionReplacement} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import {SuperadminPlansPromotionsReadService as Service,type MasterPromotionSource} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-read.service.js';

const id='11111111-1111-4111-8111-111111111111',next='22222222-2222-4222-8222-222222222222',actor='33333333-3333-4333-8333-333333333333';
const row={id,code:'SAVE10',description:null,active:true,discount_kind:'FIXED',discount_amount_minor:'9223372036854775807',currency:'INR',discount_percent:null,expires_at:new Date('2026-12-06T00:00:00Z'),max_uses:0,revision:2};
function fixture(o:{rows?:unknown;identity?:unknown;denied?:boolean;revoke?:boolean;db?:string;fail?:boolean}={}){let held=false,checks=0;const trace:string[]=[],calls:{sql:string;params?:unknown[]}[]=[];const source:MasterPromotionSource={isInitialized:true,options:{type:'postgres',database:o.db??'master_db'},async transaction(iso,work){held=true;trace.push(iso);try{const result=await work({async query(sql,params){calls.push({sql,params});if(sql.startsWith('SET TRANSACTION'))return [];if(sql.includes('AS database_name'))return o.identity??[{database_name:'master_db',read_only:'on',isolation:'repeatable read'}];if(o.fail)throw Error('query failed');return o.rows??[row];}});trace.push('commit');return result;}catch(e){trace.push('rollback');throw e;}finally{held=false;}}};const service=new Service(source,'master_db',{async authorize(op,promotionId){assert.equal(held,false);trace.push(op);checks++;return {actorId:actor,allowed:!o.denied&&!(o.revoke&&checks===2),promotionId};}});return {service,calls,trace};}
test('maps fixed discount bigint exactly and preserves null description and zero max uses',()=>{const x=mapPromotion({...row,secret:'hidden'});assert.equal(x.discountAmountMinor,row.discount_amount_minor);assert.equal(x.description,null);assert.equal(x.maxUses,0);assert.equal(x.expiresAt,'2026-12-06T00:00:00.000Z');assert.equal('secret'in x,false);assert.ok(Object.isFrozen(x));});
test('decimal percent stays exact; no amount or currency inferred',()=>{const x=mapPromotion({...row,discount_kind:'PERCENT',discount_amount_minor:null,currency:null,discount_percent:'12.3456',expires_at:null});assert.equal(x.discountPercent,'12.3456');assert.equal(x.discountAmountMinor,null);assert.equal(x.expiresAt,null);});
test('rejects invalid fixed amounts and inconsistent discount union',()=>{for(const patch of [{discount_amount_minor:'0'},{discount_amount_minor:'9223372036854775808'},{currency:null},{discount_percent:'10.0000'},{code:'lower'},{max_uses:-1},{revision:2147483648},{expires_at:new Date(NaN)}])assert.throws(()=>mapPromotion({...row,...patch}),/INVALID/);for(const p of ['0.0000','100.0001','1.23456','1e1','10'])assert.throws(()=>mapPromotion({...row,discount_kind:'PERCENT',discount_amount_minor:null,currency:null,discount_percent:p}),/INVALID/);});
test('rejects getters and unsupported pagination fields',()=>{let called=false;const r={...row};Object.defineProperty(r,'code',{get(){called=true;return 'SAVE';}});assert.throws(()=>mapPromotion(r),/INVALID/);assert.equal(called,false);for(const v of [{limit:0},{limit:101},{afterId:'bad'},{active:true}])assert.throws(()=>page(v),/INVALID/);});
test('list uses bounded cursor, soft-delete predicate, and authorization outside pool lease',async()=>{const f=fixture({rows:[row,{...row,id:next}]});const x=await f.service.list({limit:1});assert.equal(x.nextAfterId,id);assert.equal(x.items.length,1);assert.deepEqual(f.calls[2].params,['master_db',null,2]);assert.match(f.calls[2].sql,/deleted_at IS NULL/);assert.deepEqual(f.trace,['READ_PROMOTIONS','REPEATABLE READ','commit','READ_PROMOTIONS']);});
test('detail binds resource and preserves legitimate absence',async()=>{const f=fixture();assert.equal((await f.service.detail(id))?.id,id);assert.deepEqual(f.calls[2].params,['master_db',id]);assert.equal(await fixture({rows:[]}).service.detail(id),null);});
test('denial and wrong source do not access database',async()=>{for(const o of [{denied:true},{db:'tenant_db'}]){const f=fixture(o);await assert.rejects(f.service.list(),/FORBIDDEN|SOURCE_INVALID/);assert.equal(f.calls.length,0);}});
test('wrong read-only session identity fails before owner query',async()=>{const f=fixture({identity:[{database_name:'master_db',read_only:'off',isolation:'repeatable read'}]});await assert.rejects(f.service.list(),/IDENTITY_MISMATCH/);assert.equal(f.calls.length,2);assert.equal(f.trace.at(-1),'rollback');});
test('rejects duplicate, unsorted, sparse and mismatched detail rows',async()=>{for(const rows of [[row,row],[{...row,id:next},row],new Array(1)])await assert.rejects(fixture({rows}).service.list(),/INVALID/);await assert.rejects(fixture({rows:[{...row,id:next}]}).service.detail(id),/INVALID/);});
test('revocation after commit discards result, database errors propagate',async()=>{await assert.rejects(fixture({revoke:true}).service.list(),/FORBIDDEN/);await assert.rejects(fixture({fail:true}).service.list(),/query failed/);});

// Draft validation operates on the registered persistence shape, not the narrow frontend transport.
test('full promotion draft preserves exact values and rejects missing or extra fields',()=>{
 const {id:rowId,revision,...draft}=row;
 const current=mapPromotion(row);
 assert.deepEqual(validatePromotionDraft(rowId,revision,draft),current);
 const incomplete:Record<string,unknown>={...draft};delete incomplete['code'];
 for(const input of [incomplete,{...draft,id:rowId},{...draft,revision},{...draft,unexpected:true},{...draft,discount_kind:'PERCENT',discount_percent:'12.3456'}])assert.throws(()=>validatePromotionDraft(rowId,revision,input),/INVALID/);
 let invoked=false;const accessor={...draft};Object.defineProperty(accessor,'code',{get(){invoked=true;return 'X';}});
 assert.throws(()=>validatePromotionDraft(rowId,revision,accessor),/INVALID/);assert.equal(invoked,false);
});
test('replacement preparation preserves identity, detects changes and refuses stale or exhausted revisions',()=>{
 const {id:rowId,revision,...draft}=row;const current=mapPromotion(row);
 const unchanged=preparePromotionReplacement(current,revision,draft);assert.deepEqual(unchanged.changedFields,[]);
 const replacement={...draft,discount_kind:'PERCENT',discount_amount_minor:null,currency:null,discount_percent:'12.3456'};
 const result=preparePromotionReplacement(current,revision,replacement);
 assert.equal(result.candidate.id,rowId);assert.equal(result.candidate.revision,revision);assert.deepEqual(result.changedFields,['discountKind','discountAmountMinor','currency','discountPercent']);assert.ok(Object.isFrozen(result.changedFields));
 assert.throws(()=>preparePromotionReplacement(current,revision-1,replacement),/REVISION.CONFLICT/);
 assert.throws(()=>preparePromotionReplacement(current,String(revision),replacement),/REVISION.CONFLICT/);
 assert.throws(()=>preparePromotionReplacement(mapPromotion({...row,revision:2147483647}),2147483647,replacement),/REVISION.EXHAUSTED/);
});

// Conditional persistence tests use a query double; they never perform a live write.
import { SuperadminPlansPromotionsWriteRepository as WriteRepository, type WriteTransaction } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';
function writeFixture(options: { active?: boolean; database?: string; readOnly?: string; result?: unknown; afterIdentity?: () => void } = {}) {
 const calls: {sql:string;params?:unknown[]}[]=[];
 const transaction: WriteTransaction={queryRunner:{isTransactionActive:options.active??true},async query(sql,params){
  calls.push({sql,params});
  if(sql.startsWith('SELECT current_database')){options.afterIdentity?.();return [{database_name:options.database??'master_db',read_only:options.readOnly??'off'}];}
  if(options.result!==undefined)return options.result;
  return [{id:params?.[0],revision:sql.includes('INSERT INTO')?0:Number(params?.[1])+1}];
 }};
 return {transaction,calls,repository:new WriteRepository('master_db')};
}
const writeDraft=()=>{const {id:ignored,revision,...draft}=row;return draft;};
test('conditional insert uses generated identity, exact parameters and master transaction',async()=>{
 const f=writeFixture(),draft=writeDraft();const result=await f.repository.insert(f.transaction,draft);
 assert.match(result.id,/^[0-9a-f-]{36}$/);assert.equal(result.revision,0);assert.equal(f.calls.length,2);
 assert.match(f.calls[1].sql,/INSERT INTO public\.superadmin_saas_promotions/);assert.match(f.calls[1].sql,/current_database\(\)/);
 assert.equal(f.calls[1].params?.at(-1),'master_db');assert.ok(f.calls[1].params?.includes('9223372036854775807'));assert.ok(Object.isFrozen(result));
});
test('conditional replacement performs atomic revision compare and excludes deleted rows',async()=>{
 const f=writeFixture(),result=await f.repository.replace(f.transaction,id,row.revision,writeDraft());
 assert.deepEqual(result,{id,revision:row.revision+1});assert.match(f.calls[1].sql,/revision=revision\+1/);
 assert.match(f.calls[1].sql,/WHERE id=\$1::uuid AND revision=\$2 AND deleted_at IS NULL/);
 assert.deepEqual(f.calls[1].params?.slice(0,2),[id,row.revision]);
 const stale=writeFixture({result:[]});await assert.rejects(stale.repository.replace(stale.transaction,id,row.revision,writeDraft()),/REVISION.CONFLICT/);
});
test('invalid draft, missing transaction, wrong database and read-only session prevent mutation',async()=>{
 const noTx=writeFixture({active:false});await assert.rejects(noTx.repository.insert(noTx.transaction,writeDraft()),/TRANSACTION_REQUIRED/);assert.equal(noTx.calls.length,0);
 for(const options of [{database:'tenant_db'},{readOnly:'on'}]){const f=writeFixture(options);await assert.rejects(f.repository.insert(f.transaction,writeDraft()),/DATABASE_MISMATCH/);assert.equal(f.calls.length,1);}
 const invalid=writeFixture();await assert.rejects(invalid.repository.insert(invalid.transaction,{...writeDraft(),unapproved:true}),/INVALID/);assert.equal(invalid.calls.length,0);
 await assert.rejects(invalid.repository.replace(invalid.transaction,id,2147483647,writeDraft()),/REVISION.EXHAUSTED/);assert.equal(invalid.calls.length,0);
});
test('candidate is captured before asynchronous query and invalid receipts are rejected',async()=>{
 const draft=writeDraft();const original=draft.code;const f=writeFixture({afterIdentity:()=>{draft.code='CHANGED';}});
 await f.repository.replace(f.transaction,id,row.revision,draft);assert.equal(f.calls[1].params?.[2],original);
 for(const result of [[{id,revision:0}],[{id:next,revision:row.revision+1}],null,{id,revision:row.revision+1}]){const g=writeFixture({result});await assert.rejects(g.repository.replace(g.transaction,id,row.revision,writeDraft()),/RESULT_INVALID/);}
});

test('locked current snapshot is exact, revision-scoped and acquired inside the write transaction',async()=>{
 const f=writeFixture({result:[row]});const current=await f.repository.lockCurrent(f.transaction,id,row.revision);
 assert.deepEqual(current,mapPromotion(row));assert.ok(Object.isFrozen(current));
 assert.match(f.calls[1].sql,/FOR UPDATE$/);assert.match(f.calls[1].sql,/revision=\$2 AND deleted_at IS NULL/);
 assert.deepEqual(f.calls[1].params,[id,row.revision,'master_db']);
});
test('locked current snapshot rejects stale, malformed and mismatched rows',async()=>{
 const stale=writeFixture({result:[]});await assert.rejects(stale.repository.lockCurrent(stale.transaction,id,row.revision),/REVISION.CONFLICT/);
 for(const result of [[{...row,id:next}],[{...row,revision:row.revision+1}],[row,row],new Array(1)]){
  const f=writeFixture({result});await assert.rejects(f.repository.lockCurrent(f.transaction,id,row.revision),/RESULT_INVALID/);
 }
 const invalid=writeFixture();await assert.rejects(invalid.repository.lockCurrent(invalid.transaction,id,-1),/INPUT_INVALID/);assert.equal(invalid.calls.length,0);
});
test('locked snapshot fails closed when transaction ends during row query',async()=>{
 const runner={isTransactionActive:true};const repository=new WriteRepository('master_db');
 const tx:WriteTransaction={queryRunner:runner,async query(sql){if(sql.startsWith('SELECT current_database'))return [{database_name:'master_db',read_only:'off'}];runner.isTransactionActive=false;return [row];}};
 await assert.rejects(repository.lockCurrent(tx,id,row.revision),/TRANSACTION_REQUIRED/);
});
