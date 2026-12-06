// RESPONSIBILITY: Isolated registered catalog read tests with explicit external query and authorization doubles.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPlanSnapshot,page,validatePlanDraft,preparePlanReplacement} from '../../pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.ts';
import {SuperadminPlansPricingCatalogReadService as Service,type MasterCatalogSource} from '../../pricing-catalog-services/superadmin-plans-pricing-catalog-read.service.ts';
const id='11111111-1111-4111-8111-111111111111',next='22222222-2222-4222-8222-222222222222',actor='33333333-3333-4333-8333-333333333333';
const row={id,name:'Professional',currency:'INR',monthly_minor:'9223372036854775807',yearly_minor:null,half_yearly_minor:'0',branch_limit:null,member_limit:0,admin_limit:null,staff_limit:null,sms_credits:0,whatsapp_credits:null,storage_limit_bytes:'9007199254740993',api_access:null,export_access:false,advanced_reports:true,free_trial:null,trial_days:null,backup_policy:'DAILY',support_level:'PRIORITY',tier_type:'PROFESSIONAL',is_popular:false,active:true,revision:3};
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
