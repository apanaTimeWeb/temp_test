import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPromotion,page,validatePromotionDraft,preparePromotionReplacement} from '../../promotions-domain/superadmin-plans-promotions-snapshot.domain.ts';
import {SuperadminPlansPromotionsReadService as Service,type MasterPromotionSource} from '../../promotions-services/superadmin-plans-promotions-read.service.ts';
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
