// RESPONSIBILITY: Isolated projection, repository SQL boundary, migration and registry tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileAuditProjection } from '@/core/audit/domain/core-audit-projection.domain.js';
import { CoreAuditAppendRepository, type AuditChange, type AuditTransaction } from '@/core/audit/repositories/core-audit-append.repository.js';
import { CoreAuditAddChangeEvidence1796478000000 } from '@/core/audit/migrations/master/1796478000000-CoreAudit-AddChangeEvidence.js';
import { CoreAuditAddDeviceAndDetail1796479600002 } from '@/core/audit/migrations/master/1796479600002-CoreAudit-AddDeviceAndDetail.js';
import { CoreAuditAddQueryIndexes1796479600012 } from '@/core/audit/migrations/master/1796479600012-CoreAudit-AddQueryIndexes.js';
import { assertRegisteredEvent, isCanonicalEventName, EVENT_REGISTRY } from '@/core/event-registry.constants.js';
const actor='11111111-1111-4111-8111-111111111111',resource='22222222-2222-4222-8222-222222222222',request='33333333-3333-4333-8333-333333333333';
const policy={active:'boolean',amountMinor:'uint63',revision:'int32',status:['ACTIVE','INACTIVE']} as const;
const snapshot=()=>({active:true,amountMinor:'9223372036854775807',revision:1,status:'ACTIVE',password:'SECRET',email:'private@example.invalid'});
const change=():AuditChange=>({actorId:actor,actorRole:'SUPERADMIN',operation:'TEST_CHANGE',resourceType:'TEST_RESOURCE',resourceId:resource,requestId:request,libraryId:null,ipAddress:'2001:db8::1',oldValue:null,newValue:snapshot()});
test('only reviewed fields are captured; unknown secret getter is not invoked',()=>{
 const source=snapshot();Object.defineProperty(source,'password',{get(){throw Error('secret read');}});const value=compileAuditProjection(policy)(source);
 assert.deepEqual({...value},{active:true,amountMinor:'9223372036854775807',revision:1,status:'ACTIVE'});assert.ok(Object.isFrozen(value));
});
test('unsafe policy keys and arbitrary free text are denied',()=>{
 for(const key of ['passwordHash','email','accessToken','cardNumber','actorName','mobile','apiKey','passport','iban','ssn','salt','pinCode','constructor'])assert.throws(()=>compileAuditProjection({[key]:'int32'}),/INVALID/);
 assert.throws(()=>compileAuditProjection({description:[]}),/INVALID/);assert.throws(()=>compileAuditProjection(policy)({...snapshot(),status:'private@example.invalid'}),/INVALID/);
});
test('invalid numeric precision, missing fields, accessors and nested payloads fail closed',()=>{
 const project=compileAuditProjection(policy);for(const value of [9223372036854775807n,9007199254740993,'9223372036854775808','01',{}])assert.throws(()=>project({...snapshot(),amountMinor:value}),/INVALID/);
 const missing:Record<string,unknown>=snapshot();delete missing.revision;assert.throws(()=>project(missing),/INVALID/);
 const accessor=snapshot();Object.defineProperty(accessor,'active',{get(){throw Error('getter invoked');}});assert.throws(()=>project(accessor),/INVALID/);assert.equal(project(null),null);
});
test('compiled enum policy is copied before caller can modify it',()=>{const list=['ACTIVE'];const project=compileAuditProjection({status:list});list.push('UNREVIEWED');assert.throws(()=>project({status:'UNREVIEWED'}),/INVALID/);});
function fixture(options:{active?:boolean;database?:string;readOnly?:string;receipt?:unknown;onIdentity?:()=>void}={}) {
 const calls:{sql:string;params?:unknown[]}[]=[],runner={isTransactionActive:options.active??true};
 const tx:AuditTransaction={queryRunner:runner,async query(sql,params){calls.push({sql,params});if(sql.startsWith('SELECT current_database')){options.onIdentity?.();return [{name:options.database??'master_test',read_only:options.readOnly??'off'}];}return options.receipt??[{id:params?.[0]}];}};
 return {calls,runner,tx,repository:new CoreAuditAppendRepository('master_test',policy)};
}
test('append uses one caller transaction and only redacted parameterized data',async()=>{const f=fixture(),id=await f.repository.append(f.tx,change());assert.equal(f.calls.length,2);assert.match(f.calls[1].sql,/INSERT INTO public.audit_logs/);assert.equal(f.calls[1].params?.[0],id);assert.equal(f.calls[1].params?.[9],null);assert.deepEqual(JSON.parse(String(f.calls[1].params?.[10])),{active:true,amountMinor:'9223372036854775807',revision:1,status:'ACTIVE'});assert.ok(!JSON.stringify(f.calls).includes('SECRET'));});
test('inactive transaction, wrong database and read-only mode deny append',async()=>{const a=fixture({active:false});await assert.rejects(a.repository.append(a.tx,change()),/TRANSACTION/);assert.equal(a.calls.length,0);for(const options of [{database:'tenant_db'},{readOnly:'on'}]){const f=fixture(options);await assert.rejects(f.repository.append(f.tx,change()),/MISMATCH/);assert.equal(f.calls.length,1);}});
test('invalid actor, IP and absent snapshots fail before querying',async()=>{const f=fixture();for(const bad of [{...change(),actorId:'unknown'},{...change(),ipAddress:'10.0.0.0/8'},{...change(),ipAddress:'fe80::1%eth0'},{...change(),newValue:null}])await assert.rejects(f.repository.append(f.tx,bad),/INVALID/);assert.equal(f.calls.length,0);});
test('captured projection is immutable across await; wrong receipt fails',async()=>{const input=change();const f=fixture({onIdentity:()=>{(input.newValue as ReturnType<typeof snapshot>).revision=2;}});await f.repository.append(f.tx,input);assert.equal(JSON.parse(String(f.calls[1].params?.[10])).revision,1);const g=fixture({receipt:[{id:actor}]});await assert.rejects(g.repository.append(g.tx,change()),/RECEIPT.INVALID/);});
test('transaction termination before write fails closed',async()=>{const f=fixture({onIdentity:()=>{f.runner.isTransactionActive=false;}});await assert.rejects(f.repository.append(f.tx,change()),/TRANSACTION/);assert.equal(f.calls.length,1);});
test('additive migration never updates historical rows; rollback locks then guards',async()=>{const sql:string[]=[];const runner={isTransactionActive:true,async query(s:string){sql.push(s);}};const migration=new CoreAuditAddChangeEvidence1796478000000();await migration.up(runner as never);await migration.down(runner as never);assert.equal(sql.length,4);assert.match(sql[0],/ADD COLUMN "actor_role" text.*"old_value" jsonb.*"new_value" jsonb.*"ip_address" inet/);assert.match(sql[1],/ACCESS EXCLUSIVE/);assert.match(sql[2],/Refusing to drop nonempty/);assert.match(sql[3],/DROP COLUMN/);assert.ok(!sql.some(s=>/\bUPDATE\b|\bDELETE FROM\b/.test(s)));});
test('migration aborts inactive transaction and guarded rollback stops before drop',async()=>{const migration=new CoreAuditAddChangeEvidence1796478000000();let calls=0;const inactive={isTransactionActive:false,async query(){calls++;}};await assert.rejects(migration.up(inactive as never),/TRANSACTION/);await assert.rejects(migration.down(inactive as never),/TRANSACTION/);assert.equal(calls,0);const runner={isTransactionActive:true,async query(){if(++calls===2)throw Error('Refusing to drop nonempty');}};await assert.rejects(migration.down(runner as never),/Refusing/);assert.equal(calls,2);});
test('canonical registry rejects malformed and unapproved event names/versions',()=>{assert.ok(Object.isFrozen(EVENT_REGISTRY));assert.equal(isCanonicalEventName('PLANS.PLAN.UPDATED'),true);for(const name of ['PLAN_UPDATED','PLANS.UPDATED','plans.plan.updated','A.B.C.D'])assert.throws(()=>assertRegisteredEvent(name,1),/CONTRACT.INVALID/);for(const version of [0,1.5,'1',2147483648])assert.throws(()=>assertRegisteredEvent('PLANS.PLAN.UPDATED',version),/CONTRACT.INVALID/);assert.throws(()=>assertRegisteredEvent('PLANS.PLAN.UPDATED',1),/NOT_REGISTERED/);});
test('device/detail and query index migrations enforce transaction guards and additive DDL',async()=>{
 const inactive={isTransactionActive:false,async query(){throw Error('should not query');}};
 const deviceMig=new CoreAuditAddDeviceAndDetail1796479600002();
 const idxMig=new CoreAuditAddQueryIndexes1796479600012();
 await assert.rejects(deviceMig.up(inactive as never),/TRANSACTION/);
 await assert.rejects(deviceMig.down(inactive as never),/TRANSACTION/);
 await assert.rejects(idxMig.up(inactive as never),/TRANSACTION/);
 await assert.rejects(idxMig.down(inactive as never),/TRANSACTION/);
 const dSql:string[]=[];
 const dRunner={isTransactionActive:true,async query(s:string){dSql.push(s);}};
 await deviceMig.up(dRunner as never);await deviceMig.down(dRunner as never);
 assert.equal(dSql.length,4);
 assert.match(dSql[0],/ADD COLUMN "device" text, ADD COLUMN "detail" text/);
 assert.match(dSql[2],/Refusing to drop nonempty audit device or detail/);
 const iSql:string[]=[];
 const iRunner={isTransactionActive:true,async query(s:string){iSql.push(s);}};
 await idxMig.up(iRunner as never);await idxMig.down(iRunner as never);
 assert.equal(iSql.length,6);
 assert.ok(iSql.slice(0,3).every(s=>s.includes('CREATE INDEX IF NOT EXISTS')));
 assert.ok(iSql.slice(3).every(s=>s.includes('DROP INDEX IF EXISTS')));
});
