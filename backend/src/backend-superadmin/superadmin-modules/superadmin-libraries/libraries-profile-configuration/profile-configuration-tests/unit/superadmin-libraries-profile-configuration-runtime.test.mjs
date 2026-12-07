// RESPONSIBILITY: Exercise library commands, read boundaries and scoped event evidence with transactional doubles.
import test from 'node:test';import assert from 'node:assert/strict';
import {bindProfileRuntime} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-runtime.factory.js';
import {snapshotDisplayName} from '../../../../../../../dist/core/identity/repositories/core-identity-self-profile.repository.js';
import {readResourceChangeEvidence} from '../../../../../../../dist/core/event-infrastructure/domain/core-resource-change-evidence.domain.js';
import {CoreResourceChangeOutboxDispatchService} from '../../../../../../../dist/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
const u=n=>`${n}0000000-0000-4000-8000-000000000000`;
const actor=u(1),session=u(2),library=u(3),other=u(4),plan=u(5),key=u(6),requestId=u(7),role=u(8),permission=u(9);
const draft={code:'LIB-001',name:'Library',city:'Patna'};
const permissions={READ:'profile.read',RENAME:'profile.rename'};
const config={masterDatabase:'library_master',scopeKey:other,platform:{activeUserStatus:'ACTIVE',activeSessionStatus:'ACTIVE',platformRoleScope:'PLATFORM',permissions:Object.values(permissions)},permissions,redis:{namespace:'test',ttlMs:3000}};
async function fixture(){
 let state={receipts:{},rows:[{id:actor,revision:0,display_name:'Original Name',email:'owner@example.test',phone:null},{id:other,revision:0,display_name:'Other Person',email:'other@example.test',phone:null}],audit:[],outbox:[]},denied=false,denyAfter=Infinity,checks=0,failed=false,provisioned=false,mode='off',db=config.masterDatabase;const calls=[],leases=new Map();
 const identity={async verifyAccessToken(){return {actorId:actor,sessionId:session,expiresAtMs:Date.now()+30000};}};
 const source={isInitialized:true,options:{type:'postgres'},async query(){return [{name:config.masterDatabase}];},async transaction(isolation,work){const next=structuredClone(state),runner={isTransactionActive:true};let selected;
  const tx={queryRunner:runner,async query(sql,p=[]){calls.push({sql,p});
   if(sql.startsWith('SELECT current_database'))return [{name:db,read_only:mode,isolation:isolation.toLowerCase()}];
   if(sql.startsWith('SELECT current_setting'))return [{read_only:mode}];
   if(sql.includes('FROM public.users u')){assert.equal(p[0],actor);assert.equal(p[1],session);assert.match(sql,/a.library_id IS NULL AND a.branch_ref_id IS NULL/);assert.ok(Object.values(permissions).includes(p[2]));checks++;return denied||checks>denyAfter?[]:[{role_id:role,assignment_id:key,permission_id:permission}];}
   if(sql.startsWith('INSERT INTO public.idempotency_keys')){selected=JSON.stringify(p.slice(1,5));if(next.receipts[selected])return [];next.receipts[selected]={id:p[0],request_fingerprint:p[5],status:'PENDING',response_payload:null,response_status:null};return [{id:p[0]}];}
   if(sql.startsWith('SELECT id,request_fingerprint')){selected=JSON.stringify(p);return [next.receipts[selected]];}
   if(sql.startsWith('WITH done')){next.receipts[selected].status='COMPLETED';next.receipts[selected].response_payload=JSON.parse(p[0]);return [{id:p[1]}];}
   if(sql.includes('UPDATE public.users')){assert.equal(p[0],actor);assert.doesNotMatch(sql,/password_hash|SET email|SET phone/);const r=next.rows.find(x=>x.id===p[0]&&x.revision===p[2]);if(!r)return [];r.display_name=p[1];r.revision++;return [r];}
   if(sql.includes('INSERT INTO public.audit_logs')){next.audit.push(p);return [{id:p[0]}];}
   if(sql.includes('INSERT INTO public.events_log')){if(failed)throw Error('outbox failed');next.outbox.push(p);return [{event_id:p[1]}];}
   if(sql.includes('FROM public.users WHERE')){assert.equal(p[0],actor);assert.doesNotMatch(sql,/password_hash|SELECT \*/);return next.rows.filter(x=>x.id===p[0]);}
   throw Error('Unexpected SQL: '+sql);
  }};try{const result=await work(tx);state=next;return result;}finally{runner.isTransactionActive=false;}}};
 const redis={async sendCommand(p){if(p[0]==='SET'){if(leases.has(p[1]))return null;leases.set(p[1],p[2]);return 'OK';}assert.equal(p[0],'EVAL');if(leases.get(p[3])!==p[4])return 0;leases.delete(p[3]);return 1;}};
 const runtime=await bindProfileRuntime(source,identity,redis,config,()=>{}),request=await runtime.forRequest({token:'verified',requestId,ipAddress:'127.0.0.1'});
 return {request,calls,leases,get state(){return state;},deny(){denied=true;},denyAfter(n){denyAfter=n;},fail(){failed=true;},provision(){provisioned=true;},readOnly(){mode='on';},wrongDb(){db='tenant_db';}};
}
test('self profile reads only authenticated identity and excludes secrets',async()=>{const f=await fixture();assert.deepEqual(await f.request.read(),{id:actor,revision:0,fullName:'Original Name',email:'owner@example.test',phone:null});f.deny();await assert.rejects(f.request.read(),/FORBIDDEN/);});
test('display name only: no contact, credential, id or privilege changes',()=>{assert.equal(snapshotDisplayName({fullName:' New Name '}),'New Name');for(const x of [{fullName:'x'},{fullName:'Valid Name',email:'other@example.test'},{fullName:'Valid Name',phone:'12345678'},{fullName:'Valid Name',id:other},{fullName:'Valid Name',role:'SUPERADMIN'}])assert.throws(()=>snapshotDisplayName(x),/INVALID/);});
test('rename CAS, audit and outbox do not leak PII; replay does not mutate twice',async()=>{const f=await fixture(),a=await f.request.rename(0,key,{fullName:'New Name'});assert.deepEqual(await f.request.rename(0,key,{fullName:'New Name'}),a);assert.equal(f.state.rows[0].revision,1);assert.equal(f.state.rows[1].display_name,'Other Person');assert.equal((await f.request.read()).fullName,'New Name');assert.equal(f.state.audit.length,1);assert.doesNotMatch(JSON.stringify(f.state.audit),/New Name|Original Name|example.test/);assert.deepEqual(JSON.parse(f.state.outbox[0][6]),{aggregateId:actor,revision:1,requestId});await assert.rejects(f.request.rename(0,u(3),{fullName:'Stale Name'}),/CONFLICT/);});
test('revoked permission or changed fingerprint prevents replay',async()=>{const f=await fixture();await f.request.rename(0,key,{fullName:'New Name'});await assert.rejects(f.request.rename(0,key,{fullName:'Other Name'}),/FINGERPRINT_CONFLICT/);f.deny();await assert.rejects(f.request.rename(0,key,{fullName:'New Name'}),/FORBIDDEN/);});
test('outbox failure and post-write revocation undo rename and receipt',async()=>{for(const change of [f=>f.fail(),f=>f.denyAfter(3)]){const f=await fixture(),before=structuredClone(f.state);change(f);await assert.rejects(f.request.rename(0,key,{fullName:'New Name'}),/outbox failed|FORBIDDEN/);assert.deepEqual(f.state,before);}});
test('wrong database and read-only denial preserve own profile',async()=>{for(const change of [f=>f.wrongDb(),f=>f.readOnly()]){const f=await fixture();change(f);await assert.rejects(f.request.rename(0,key,{fullName:'New Name'}),/MISMATCH|WRITE_TRANSACTION_REQUIRED/);assert.equal(f.state.rows[0].revision,0);}});
