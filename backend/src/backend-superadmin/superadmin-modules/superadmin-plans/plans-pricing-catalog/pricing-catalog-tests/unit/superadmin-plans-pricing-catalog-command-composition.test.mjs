// RESPONSIBILITY: Compose actual retry, command service and owner repository against a transactional SQL double.
// No production scope, authorization, lifecycle or audit/outbox contract is inferred by these tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CoreIdempotencyTransactionRepository} from '../../../../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {SuperadminPlansPricingCatalogWriteService as Service} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-write.service.js';
import {SuperadminPlansPricingCatalogWriteRepository as Repository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
const database='master_test',actor=randomUUID(),scope=randomUUID(),request=randomUUID();
const draft=()=>({name:'Plan',currency:'INR',monthly_minor:'9223372036854775807',yearly_minor:null,half_yearly_minor:null,branch_limit:null,member_limit:0,admin_limit:null,staff_limit:null,seat_limit:null,locker_limit:null,sms_credits:null,whatsapp_credits:null,storage_limit_bytes:null,api_access:null,export_access:null,advanced_reports:null,free_trial:null,trial_days:null,backup_policy:null,support_level:null,tier_type:null,is_popular:false,active:true});
const columns=Object.keys(draft());
async function fixture(){
 let state={rows:new Map(),keys:new Map(),effects:[]},authorizations=0,denied=false,effectsFail=false;
 const source={isInitialized:true,options:{type:'postgres',database},async query(){return [{name:database}];},async transaction(isolation,work){
  assert.equal(isolation,'READ COMMITTED');const next=structuredClone(state);const runner={isTransactionActive:true};
  const keyOf=args=>JSON.stringify(args);
  const tx={queryRunner:runner,async query(sql,p){
   assert.equal(runner.isTransactionActive,true);
   if(sql.startsWith('SELECT current_database() AS name'))return [{name:database}];
   if(sql.startsWith('SELECT current_database() AS database_name'))return [{database_name:database,read_only:'off'}];
   if(sql.startsWith('INSERT INTO public.idempotency_keys')){const k=keyOf(p.slice(1,5));if(next.keys.has(k))return [];next.keys.set(k,{id:p[0],request_fingerprint:p[5],status:'PENDING',response_payload:null});return [{id:p[0]}];}
   if(sql.startsWith('SELECT id,request_fingerprint'))return next.keys.has(keyOf(p))?[next.keys.get(keyOf(p))]:[];
   if(sql.startsWith('WITH done AS')){const row=[...next.keys.values()].find(x=>x.id===p[1]&&x.status==='PENDING');if(!row)return [];row.status='COMPLETED';row.response_payload=JSON.parse(p[0]);return [{id:row.id}];}
   if(sql.startsWith('WITH inserted AS (INSERT INTO public.superadmin_saas_plans')){assert.equal(p.at(-1),database);const row={id:p[0],revision:0};columns.forEach((c,i)=>row[c]=p[i+1]);next.rows.set(row.id,row);return [{id:row.id,revision:0}];}
   if(sql.startsWith('SELECT ')&&sql.includes('FROM public.superadmin_saas_plans')&&sql.endsWith('FOR UPDATE')){const row=next.rows.get(p[0]);return row&&row.revision===p[1]?[row]:[];}
   if(sql.startsWith('WITH changed AS (UPDATE public.superadmin_saas_plans')){assert.equal(p.at(-1),database);const row=next.rows.get(p[0]);if(!row||row.revision!==p[1])return [];columns.forEach((c,i)=>row[c]=p[i+2]);row.revision++;return [{id:row.id,revision:row.revision}];}
   if(sql==='TEST_ONLY_EFFECT'){next.effects.push(p[0]);return [];}
   throw Error('Unexpected SQL: '+sql);
  }};
  try{const value=await work(tx);state=next;return value;}finally{runner.isTransactionActive=false;}
 }};
 const retry=await CoreIdempotencyTransactionRepository.bind(source,database);
 const authority={async authorize(target){authorizations++;return {actorId:actor,scopeKey:scope,requestId:request,allowed:!denied,operation:target.operation,resourceId:target.id};}};
 const policy={async check(tx){assert.equal(tx.queryRunner.isTransactionActive,true);return true;}};
 const effects={async record(tx,{receipt}){await tx.query('TEST_ONLY_EFFECT',[receipt]);return !effectsFail;}};
 const service=new Service(new Repository(database),authority,retry,policy,effects);
 return {service,get state(){return state;},get authorizations(){return authorizations;},deny(){denied=true;},failEffects(value){effectsFail=value;}};
}
test('actual retry + command + write repository replays one committed receipt and rejects changed payload',async()=>{
 const f=await fixture(),key=randomUUID(),first=await f.service.create(key,draft());
 assert.deepEqual(await f.service.create(key,draft()),first);assert.equal(f.authorizations,2);assert.equal(f.state.rows.size,1);assert.equal(f.state.keys.size,1);assert.equal(f.state.effects.length,1);
 await assert.rejects(f.service.create(key,{...draft(),name:'DIFFERENT'}),/FINGERPRINT_CONFLICT/);assert.equal(f.state.rows.size,1);
 f.deny();await assert.rejects(f.service.create(key,draft()),/FORBIDDEN/);assert.equal(f.state.effects.length,1);
});
test('effects rejection rolls back resource, retry reservation and test effect together',async()=>{
 const f=await fixture(),key=randomUUID();f.failEffects(true);await assert.rejects(f.service.create(key,draft()),/EFFECTS_REQUIRED/);
 assert.equal(f.state.rows.size,0);assert.equal(f.state.keys.size,0);assert.equal(f.state.effects.length,0);
 f.failEffects(false);const receipt=await f.service.create(key,draft());assert.equal(f.state.rows.get(receipt.id).revision,0);assert.equal(f.state.effects.length,1);
});
test('actual lock and replace use committed revision; same-key replay does not write twice',async()=>{
 const f=await fixture(),created=await f.service.create(randomUUID(),draft()),key=randomUUID(),replacement={...draft(),name:'REPLACED'};
 const receipt=await f.service.replace(created.id,0,key,replacement);assert.equal(receipt.revision,1);assert.deepEqual(await f.service.replace(created.id,0,key,replacement),receipt);assert.equal(f.state.rows.get(created.id).revision,1);assert.equal(f.state.effects.length,2);
 await assert.rejects(f.service.replace(created.id,0,randomUUID(),replacement),/REVISION.CONFLICT/);assert.equal(f.state.keys.size,2);assert.equal(f.state.effects.length,2);
});
