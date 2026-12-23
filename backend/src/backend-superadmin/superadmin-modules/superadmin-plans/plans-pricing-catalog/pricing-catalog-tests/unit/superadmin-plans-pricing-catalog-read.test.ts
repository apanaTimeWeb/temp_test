// RESPONSIBILITY: Isolated registered catalog read tests with explicit external query and authorization doubles.

import test from 'node:test';
import assert from 'node:assert/strict';

import {mapPlanSnapshot,page,validatePlanDraft,preparePlanReplacement} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {SuperadminPlansPricingCatalogReadService as Service,type MasterCatalogSource} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-read.service.js';

const id='11111111-1111-4111-8111-111111111111',next='22222222-2222-4222-8222-222222222222',actor='33333333-3333-4333-8333-333333333333';
const row={id,name:'Professional',currency:'INR',monthly_minor:'9223372036854775807',yearly_minor:null,half_yearly_minor:'0',branch_limit:null,member_limit:0,admin_limit:null,staff_limit:null,seat_limit:null,locker_limit:null,sms_credits:0,whatsapp_credits:null,storage_limit_bytes:'9007199254740993',api_access:null,export_access:false,advanced_reports:true,free_trial:null,trial_days:null,backup_policy:'DAILY',support_level:'PRIORITY',tier_type:'PROFESSIONAL',is_popular:false,active:true,revision:3};
function fixture(options:{rows?:unknown;grant?:unknown;identity?:unknown;revokeAt?:number;db?:string;fail?:boolean}={}){const trace:string[]=[],calls:{sql:string;params?:unknown[]}[]=[];let auth=0,held=false;const source:MasterCatalogSource={isInitialized:true,options:{type:'postgres',database:options.db??'master_db'},async transaction(isolation,work){trace.push(isolation);held=true;try{const result=await work({async query(sql,params){calls.push({sql,params});if(sql.startsWith('SET TRANSACTION'))return [];if(sql.includes('AS database_name'))return options.identity??[{database_name:'master_db',read_only:'on',isolation:'repeatable read'}];if(options.fail)throw Error('query failed');return options.rows??[row];}});trace.push('commit');return result;}catch(e){trace.push('rollback');throw e;}finally{held=false;}}};const authority={async authorize(op:string,planId?:string){assert.equal(held,false);auth++;trace.push(op);return options.revokeAt===auth?{actorId:actor,allowed:false}:options.grant??{actorId:actor,allowed:true,planId};}};return {service:new Service(source,'master_db',authority),calls,trace};}
test('preserves bigint precision, null limits and zero; excludes extra fields',()=>{const x=mapPlanSnapshot({...row,secret:'hidden'});assert.equal(x.monthlyMinor,'9223372036854775807');assert.equal(x.storageLimitBytes,'9007199254740993');assert.equal(x.yearlyMinor,null);assert.equal(x.branchLimit,null);assert.equal(x.memberLimit,0);assert.equal(x.exportAccess,false);assert.equal('secret'in x,false);assert.ok(Object.isFrozen(x));});
test('rejects invalid decimal, overflow, enums, inconsistent trials and revision',()=>{for(const patch of [{monthly_minor:'9223372036854775808'},{monthly_minor:1},{monthly_minor:'01'},{currency:'inr'},{branch_limit:-1},{backup_policy:'UNKNOWN'},{free_trial:true},{free_trial:false,trial_days:1},{revision:2147483648}])assert.throws(()=>mapPlanSnapshot({...row,...patch}),/INVALID/);});
test('no getters are invoked and unknown pagination fields rejected',()=>{let called=false;const r={...row};Object.defineProperty(r,'name',{get(){called=true;return 'Name';}});assert.throws(()=>mapPlanSnapshot(r),/INVALID/);assert.equal(called,false);for(const x of [{limit:0},{limit:101},{afterId:'bad'},{active:true}])assert.throws(()=>page(x),/INVALID/);});
test('bounded ordered pagination in read-only master transaction; next cursor not fabricated',async()=>{const f=fixture({rows:[row,{...row,id:next}]});const result=await f.service.list({limit:1});assert.equal(result.items.length,1);assert.equal(result.nextAfterId,id);assert.ok(Object.isFrozen(result.items));assert.deepEqual(f.calls[2].params,['master_db',null,2]);assert.match(f.calls[2].sql,/deleted_at IS NULL/);assert.match(f.calls[2].sql,/ORDER BY id ASC LIMIT \$3/);assert.deepEqual(f.trace,['READ_CATALOG','REPEATABLE READ','commit','READ_CATALOG']);});
test('detail uses resource authorization and parameterized id',async()=>{const f=fixture();assert.equal((await f.service.detail(id))?.id,id);assert.deepEqual(f.calls[2].params,['master_db',id]);assert.ok(!f.calls[2].sql.includes(id));assert.equal(await fixture({rows:[]}).service.detail(id),null);});
test('authorization denial precedes any database work',async()=>{const f=fixture({grant:{actorId:actor,allowed:false}});await assert.rejects(f.service.list(),/FORBIDDEN/);assert.equal(f.calls.length,0);const g=fixture({grant:{actorId:actor,allowed:true,planId:next}});await assert.rejects(g.service.detail(id),/FORBIDDEN/);assert.equal(g.calls.length,0);});
test('wrong source and wrong session read mode fail closed',async()=>{const f=fixture({db:'tenant_one'});await assert.rejects(f.service.list(),/SOURCE_INVALID/);assert.equal(f.calls.length,0);for(const identity of [[{database_name:'tenant_one',read_only:'on',isolation:'repeatable read'}],[{database_name:'master_db',read_only:'off',isolation:'repeatable read'}]]){const g=fixture({identity});await assert.rejects(g.service.list(),/IDENTITY_MISMATCH/);assert.equal(g.calls.length,2);assert.equal(g.trace.at(-1),'rollback');}});
test('duplicate, unsorted, wrong resource and over-limit rows fail closed',async()=>{for(const rows of [[row,row],[{...row,id:next},row],new Array(1),[row,{...row,id:next},{...row,id:actor}]])await assert.rejects(fixture({rows}).service.list({limit:1}),/INVALID/);await assert.rejects(fixture({rows:[{...row,id:next}]}).service.detail(id),/INVALID/);});
test('permission revocation after commit discards results',async()=>{for(const revokeAt of [2])await assert.rejects(fixture({revokeAt}).service.list(),/FORBIDDEN/);});
test('legitimate empty catalog and errors propagate rather than fixture data',async()=>{assert.deepEqual(await fixture({rows:[]}).service.list(),{items:[],nextAfterId:null});await assert.rejects(fixture({fail:true}).service.list(),/query failed/);});

// Draft validation operates on the registered persistence shape, not the narrow frontend transport.
test('full plan draft preserves exact values and rejects missing or extra fields',()=>{
 const {id:rowId,revision,...draft}=row;
 const current=mapPlanSnapshot(row);
 assert.deepEqual(validatePlanDraft(rowId,revision,draft),current);
 const incomplete:Record<string,unknown>={...draft};delete incomplete['name'];
 for(const input of [incomplete,{...draft,id:rowId},{...draft,revision},{...draft,unexpected:true},{...draft,monthly_minor:9007199254740993}])assert.throws(()=>validatePlanDraft(rowId,revision,input),/INVALID/);
 let invoked=false;const accessor={...draft};Object.defineProperty(accessor,'name',{get(){invoked=true;return 'X';}});
 assert.throws(()=>validatePlanDraft(rowId,revision,accessor),/INVALID/);assert.equal(invoked,false);
});
test('replacement preparation preserves identity, detects changes and refuses stale or exhausted revisions',()=>{
 const {id:rowId,revision,...draft}=row;const current=mapPlanSnapshot(row);
 const unchanged=preparePlanReplacement(current,revision,draft);assert.deepEqual(unchanged.changedFields,[]);
 const replacement={...draft,name:'Enterprise',monthly_minor:'9007199254740993'};
 const result=preparePlanReplacement(current,revision,replacement);
 assert.equal(result.candidate.id,rowId);assert.equal(result.candidate.revision,revision);assert.deepEqual(result.changedFields,['name','monthlyMinor']);assert.ok(Object.isFrozen(result.changedFields));
 assert.throws(()=>preparePlanReplacement(current,revision-1,replacement),/REVISION.CONFLICT/);
 assert.throws(()=>preparePlanReplacement(current,String(revision),replacement),/REVISION.CONFLICT/);
 assert.throws(()=>preparePlanReplacement(mapPlanSnapshot({...row,revision:2147483647}),2147483647,replacement),/REVISION.EXHAUSTED/);
});

// Conditional persistence tests use a query double; they never perform a live write.
import { SuperadminPlansPricingCatalogWriteRepository as WriteRepository, type WriteTransaction } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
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
 assert.match(f.calls[1].sql,/INSERT INTO public\.superadmin_saas_plans/);assert.match(f.calls[1].sql,/current_database\(\)/);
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
 const draft=writeDraft();const original=draft.name;const f=writeFixture({afterIdentity:()=>{draft.name='CHANGED';}});
 await f.repository.replace(f.transaction,id,row.revision,draft);assert.equal(f.calls[1].params?.[2],original);
 for(const result of [[{id,revision:0}],[{id:next,revision:row.revision+1}],null,{id,revision:row.revision+1}]){const g=writeFixture({result});await assert.rejects(g.repository.replace(g.transaction,id,row.revision,writeDraft()),/RESULT_INVALID/);}
});

test('locked current snapshot is exact, revision-scoped and acquired inside the write transaction',async()=>{
 const f=writeFixture({result:[row]});const current=await f.repository.lockCurrent(f.transaction,id,row.revision);
 assert.deepEqual(current,mapPlanSnapshot(row));assert.ok(Object.isFrozen(current));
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
