// Dependency-free executable smoke tests; not a substitute for approved Jest/PostgreSQL suites.
import assert from 'node:assert/strict';
import {validatePolicy,type DatabasePolicy} from '../../src/core/database/database-policy.ts';
import {immutableColumns,softDeleteColumns} from '../../src/core/database/base-entity.ts';
import {TenantRegistry,type TenantRecord,type MasterRegistryStore} from '../../src/core/database/tenant-registry.ts';
import {TenantContext,type TenantAuthPort} from '../../src/core/database/tenant-context.ts';
import {DataSourceRouter,type ManagedDataSource,type DataSourceFactory} from '../../src/core/database/data-source-router.ts';
import {TenantAwareRepository,type Predicate} from '../../src/core/database/tenant-aware.repository.ts';
import {MigrationOrchestrator,type MigrationPort} from '../../src/core/database/migration-orchestrator.ts';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',U='33333333-3333-4333-8333-333333333333',BR='44444444-4444-4444-8444-444444444444',ATT='55555555-5555-4555-8555-555555555555';
const p:DatabasePolicy={masterDatabase:'library_master',schemaVersion:'test-v1',totalConnections:6,masterPool:2,tenantPool:2,maxTenantPools:2,acquireMs:100,idleMs:10,statementMs:100,transactionMs:200};
const policy=validatePolicy(p);
const row=(id:string,db:string,status:TenantRecord['status']='ACTIVE'):TenantRecord=>({libraryId:id,databaseIdentifier:db,schemaVersion:status==='ACTIVE'?'test-v1':null,status,attemptId:ATT,revision:0,verifiedAt:status==='ACTIVE'?'2026-01-01T00:00:00Z':null});
const rows=new Map([[A,row(A,'tenant_a')],[B,row(B,'tenant_b')]]);let audits=0;
const store:MasterRegistryStore={async get(id){return rows.get(id)??null;},async ownerOfDatabase(db){const matches=[...rows.values()].filter(r=>r.databaseIdentifier===db);return matches.length===1?matches[0].libraryId:null;},async compareAndAudit(prev,next){if(rows.get(prev.libraryId)?.revision!==prev.revision)return false;rows.set(next.libraryId,{...next});audits++;return true;}};
const reg=new TenantRegistry(store,policy);
const auth:TenantAuthPort={async verifyJwt(token){if(token==='bad')throw Error('rejected');return {subject:U,gymId:token==='b'?B:A,branchId:token==='no-branch'?undefined:BR,expiresAtMs:Date.now()+60000};},async authorize(c){return c.subject===U;}};
const ctx=new TenantContext(auth,reg);let opens=0,closes=0,now=0;
const factory:DataSourceFactory<ManagedDataSource>={async open(o){opens++;assert.equal(o.synchronize,false);assert.equal(o.poolSize,2);return {databaseIdentifier:o.databaseIdentifier,async close(){closes++;}};}};
const router=new DataSourceRouter(policy,factory,reg,ctx,()=>now);let assertions=0;
async function check(name:string,fn:()=>Promise<void>|void):Promise<void>{await fn();assertions++;process.stdout.write('PASS '+name+'\n');}
await check('budget and timeouts reject invalid configuration',()=>{assert.throws(()=>validatePolicy({...p,totalConnections:5}));assert.throws(()=>validatePolicy({...p,statementMs:300}));});
await check('immutable base excludes deletedAt',()=>{assert.equal('deletedAt' in immutableColumns,false);assert.equal(softDeleteColumns.deletedAt.nullable,true);});
await check('master separated and reused',async()=>{assert.equal(await router.withMaster(async s=>s.databaseIdentifier),'library_master');await router.withMaster(async()=>{});assert.equal(opens,1);});
await check('missing context / bad JWT / denied authorization',async()=>{await assert.rejects(router.withTenant(async()=>{}));await assert.rejects(ctx.run('bad',async()=>{}));const denied=new TenantContext({...auth,async authorize(){return false;}},reg);await assert.rejects(denied.run('a',async()=>{}));});
await check('parallel ALS contexts and single-flight pools',async()=>{const seen=await Promise.all([ctx.run('a',()=>router.withTenant(async s=>s.databaseIdentifier)),ctx.run('b',()=>router.withTenant(async s=>s.databaseIdentifier)),ctx.run('a',()=>router.withTenant(async s=>s.databaseIdentifier))]);assert.deepEqual(seen,['tenant_a','tenant_b','tenant_a']);assert.equal(opens,3);});
await check('nested context rejected',async()=>{await ctx.run('a',async()=>{await assert.rejects(ctx.run('b',async()=>{}));});});
await check('tenant and branch predicates ANDed; hostile filters rejected',async()=>{let seen:readonly Predicate[]=[];const repo=new TenantAwareRepository(ctx,router,{async find(s,p){assert.equal(s.databaseIdentifier,'tenant_a');seen=p;return []; }},'BRANCH_SCOPED',true,['status']);await ctx.run('a',async()=>{assert.equal(await repo.findById(U),null);assert.deepEqual(seen,[{field:'gymId',op:'eq',value:A},{field:'branchId',op:'eq',value:BR},{field:'deletedAt',op:'is-null'},{field:'id',op:'eq',value:U}]);await assert.rejects(repo.find({gymId:B}));await assert.rejects(repo.find({status:'x'},101));await assert.rejects(repo.find({unknown:'x'}));});await assert.rejects(ctx.run('no-branch',()=>repo.find()));});
await check('immutable read skips soft-delete predicate',async()=>{const repo=new TenantAwareRepository(ctx,router,{async find(_s,p){assert.equal(p.some(x=>x.field==='deletedAt'),false);return []; }},'GYM_SCOPED',false,[]);await ctx.run('b',()=>repo.find());});
await check('stale and suspended registry cannot route',async()=>{await ctx.run('a',async()=>{rows.set(A,{...rows.get(A)!,revision:1});await assert.rejects(router.withTenant(async()=>{}));});rows.set(A,{...rows.get(A)!,status:'SUSPENDED'});await assert.rejects(ctx.run('a',async()=>{}));rows.set(A,row(A,'tenant_a'));});
await check('idle eviction never closes leased source',async()=>{let release!:()=>void;let started!:()=>void;const gate=new Promise<void>(r=>release=r),ready=new Promise<void>(r=>started=r);const work=ctx.run('a',()=>router.withTenant(async()=>{started();await gate;}));await ready;now=20;await router.sweepIdle();assert.equal(closes,1);release();await work;now=40;await router.sweepIdle();assert.equal(closes,2);});
await check('wrong connected database quarantined and denied',async()=>{const bad=new DataSourceRouter(policy,{async open(){return {databaseIdentifier:'wrong',async close(){}};}},reg,ctx);await assert.rejects(ctx.run('a',()=>bad.withTenant(async()=>{})));await bad.shutdown();});
await check('migration failure persists fail state; retry verifies before activation',async()=>{rows.set(A,row(A,'tenant_a','REQUESTED'));let fail=true;const steps:string[]=[];const port:MigrationPort={async withExclusive(_key,work){return work();},async createOrVerifyTenant(){steps.push('create');},async migrateTenant(){steps.push('migrate');if(fail)throw Error('migration failed');},async verifyTenant(){steps.push('verify');return {schemaVersion:'test-v1',verifiedAt:'2026-01-01T00:00:00Z'};},async migrateMaster(){steps.push('master');},async verifyMaster(){return true;}};const m=new MigrationOrchestrator(reg,port,policy);await assert.rejects(m.resumeTenant(A,ATT));assert.equal(rows.get(A)?.status,'MIGRATION_FAILED');await assert.rejects(reg.active(A));fail=false;assert.equal((await m.resumeTenant(A,ATT)).status,'ACTIVE');assert.deepEqual(steps,['create','migrate','migrate','verify']);assert.equal(audits,6);await m.runMaster();assert.equal(steps.at(-1),'master');});
await check('duplicate database registration denied',async()=>{rows.set(B,row(B,'tenant_a'));await assert.rejects(ctx.run('a',async()=>{}));await assert.rejects(ctx.run('b',async()=>{}));rows.set(B,row(B,'tenant_b'));});
await check('detached async context revoked after request completion',async()=>{let release!:()=>void;const gate=new Promise<void>(r=>release=r);let late!:Promise<void>;await ctx.run('a',async()=>{late=gate.then(async()=>{await assert.rejects(router.withTenant(async()=>{}));});});release();await late;});
await check('registry suspension during pool open prevents callback',async()=>{
  let called=false;
  const race=new DataSourceRouter(policy,{async open(o){rows.set(A,{...rows.get(A)!,status:'SUSPENDED',revision:1});return {databaseIdentifier:o.databaseIdentifier,async close(){}};}},reg,ctx);
  await assert.rejects(ctx.run('a',()=>race.withTenant(async()=>{called=true;})));
  assert.equal(called,false);await race.shutdown();rows.set(A,row(A,'tenant_a'));
});
await check('full cache evicts idle LRU but never leased source',async()=>{
  const small=validatePolicy({...p,maxTenantPools:1});const evicted:string[]=[];
  const r=new DataSourceRouter(small,{async open(o){return {databaseIdentifier:o.databaseIdentifier,async close(){evicted.push(o.databaseIdentifier);}};}},reg,ctx,()=>0);
  await ctx.run('a',()=>r.withTenant(async()=>{}));await ctx.run('b',()=>r.withTenant(async()=>{}));assert.deepEqual(evicted,['tenant_a']);
  let release!:()=>void;let start!:()=>void;const gate=new Promise<void>(r=>release=r),ready=new Promise<void>(r=>start=r);
  const held=ctx.run('b',()=>r.withTenant(async()=>{start();await gate;}));await ready;
  await assert.rejects(ctx.run('a',()=>r.withTenant(async()=>{})),/DATABASE.POOL.CAPACITY/);assert.deepEqual(evicted,['tenant_a']);release();await held;await r.shutdown();
});
await check('malformed truthy authorization and extra claim fields rejected or stripped',async()=>{
  const invalid=new TenantContext({...auth,async authorize(){return 'yes' as unknown as boolean;}},reg);await assert.rejects(invalid.run('a',async()=>{}));
  const extra=new TenantContext({...auth,async verifyJwt(t){return {...await auth.verifyJwt(t),role:'untrusted-extra'};}},reg);
  await extra.run('a',async()=>{assert.equal('role' in extra.current(),false);});
});
await check('registry transition refuses same revision with different database identity',async()=>{
  rows.set(A,row(A,'tenant_a','REQUESTED'));const old=await reg.get(A);rows.set(A,{...rows.get(A)!,databaseIdentifier:'tenant_c'});
  await assert.rejects(reg.transition(old,'PROVISIONING'),/TENANT.REGISTRY.CONFLICT/);rows.set(A,row(A,'tenant_a'));
});
await check('shutdown stops new acquisitions',async()=>{await router.shutdown();await assert.rejects(router.withMaster(async()=>{}));});
process.stdout.write('TOTAL '+assertions+' passed\n');
