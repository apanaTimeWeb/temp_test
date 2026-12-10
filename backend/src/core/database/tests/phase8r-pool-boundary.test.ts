// RESPONSIBILITY: Regression tests for shared pool configuration and routing boundaries.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validatePolicy,type DatabasePolicy} from '@/core/database/database-policy.js';
import {TenantPoolBudget} from '@/core/database/tenant-pool-budget.js';
import {DataSourceRouter,type ManagedDataSource,type DataSourceFactory} from '@/core/database/data-source-router.js';
import type {TenantContext,TenantScope} from '@/core/database/tenant-context.js';
import type {TenantRegistry,TenantRecord} from '@/core/database/tenant-registry.js';
const policy:DatabasePolicy={masterDatabase:'library_master',schemaVersion:'v1',totalConnections:4,masterPool:2,tenantPool:2,maxTenantPools:1,acquireMs:100,idleMs:1000,statementMs:100,transactionMs:200};
const libraryId='11111111-1111-4111-8111-111111111111';
function fixture(){
  const scope:Readonly<TenantScope>=Object.freeze({subject:'22222222-2222-4222-8222-222222222222',libraryId,expiresAtMs:Date.now()+60000,databaseIdentifier:'tenant_a',registryRevision:0});
  const record:Readonly<TenantRecord>=Object.freeze({libraryId:libraryId,databaseIdentifier:'tenant_a',revision:0,status:'ACTIVE',attemptId:'33333333-3333-4333-8333-333333333333',schemaVersion:'v1',verifiedAt:'2026-01-01T00:00:00Z'});
  const context={current:()=>scope} as unknown as TenantContext;
  const sources:{databaseIdentifier:string;close():Promise<void>}[]=[];
  const factory:DataSourceFactory<ManagedDataSource>={async open(request){const s={databaseIdentifier:request.databaseIdentifier,async close(){}};sources.push(s);return s;}};
  return {scope,record,context,sources,factory};
}
test('policy snapshot reads each configuration scalar once and strips extras',()=>{
  let reads=0;
  const input={...policy,unexpected:'ignored',get tenantPool(){return ++reads===1?2:999;}};
  const result=validatePolicy(input);
  assert.equal(reads,1);assert.equal(result.tenantPool,2);assert.equal('unexpected' in result,false);assert.ok(Object.isFrozen(result));
});
test('invalid policy values fail closed without coercion',()=>{
  assert.throws(()=>validatePolicy(null as unknown as DatabasePolicy),/DATABASE.CONFIG.INVALID/);
  assert.throws(()=>validatePolicy({...policy,tenantPool:'2' as unknown as number}),/DATABASE.CONFIG.INVALID/);
  assert.throws(()=>validatePolicy({...policy,totalConnections:3}),/DATABASE.CONFIG.BUDGET_EXCEEDED/);
});
test('registry may lease the master pool without deadlocking tenant acquisition',{timeout:1000},async()=>{
  const f=fixture();let router!:DataSourceRouter<ManagedDataSource>;let reads=0;
  const registry={async active(){reads++;return router.withMaster(async source=>{assert.equal(source.databaseIdentifier,'library_master');return f.record;});}} as unknown as TenantRegistry;
  router=new DataSourceRouter(policy,f.factory,registry,f.context);
  assert.equal(await router.withTenant(async source=>source.databaseIdentifier),'tenant_a');
  assert.equal(reads,2);assert.equal(f.sources.length,2);await router.shutdown();
});
test('registry revision change after acquiring pool denies callback and releases lease',async()=>{
  const f=fixture();let reads=0;let called=false;
  const registry={async active(){return ++reads===1?f.record:{...f.record,revision:1};}} as unknown as TenantRegistry;
  const router=new DataSourceRouter(policy,f.factory,registry,f.context);
  await assert.rejects(router.withTenant(async()=>{called=true;}),/TENANT.REGISTRY.CONTEXT_STALE/);
  assert.equal(called,false);await router.shutdown();
});
test('changed connected identity after registry recheck denies callback and releases lease',async()=>{
  const f=fixture();let reads=0;let called=false;
  const registry={async active(){if(++reads===2)f.sources[0].databaseIdentifier='tenant_b';return f.record;}} as unknown as TenantRegistry;
  const router=new DataSourceRouter(policy,f.factory,registry,f.context);
  await assert.rejects(router.withTenant(async()=>{called=true;}),/DATABASE.SOURCE.IDENTITY_MISMATCH/);
  assert.equal(called,false);await router.shutdown();
});

test('provisioning reservation prevents routed tenant pool exceeding process budget',async()=>{const f=fixture(),budget=new TenantPoolBudget(policy),registry={async active(){return f.record;}} as unknown as TenantRegistry,router=new DataSourceRouter(policy,f.factory,registry,f.context,Date.now,budget);const reservation=budget.reserve('tenant_b','PROVISIONING');await assert.rejects(router.withTenant(async()=>1),/CAPACITY/);assert.equal(f.sources.length,0);reservation.releaseAfterClose();await router.withTenant(async()=>1);assert.equal(budget.available,0);assert.throws(()=>budget.reserve('tenant_b','PROVISIONING'),/CAPACITY/);await router.shutdown();assert.equal(budget.available,1);});
test('router close failure retains shared slot until verified shutdown',async()=>{const f=fixture(),budget=new TenantPoolBudget(policy),registry={async active(){return f.record;}} as unknown as TenantRegistry;let fail=true;const factory:DataSourceFactory<ManagedDataSource>={async open(r){return {databaseIdentifier:r.databaseIdentifier,async close(){if(fail)throw Error('close failed');}};}};const router=new DataSourceRouter(policy,factory,registry,f.context,Date.now,budget);await router.withTenant(async()=>1);await assert.rejects(router.shutdown(),/close failed/);assert.equal(budget.available,0);fail=false;await router.shutdown();assert.equal(budget.available,1);});
test('failed routed pool open conservatively retains shared slot',async()=>{const f=fixture(),budget=new TenantPoolBudget(policy),registry={async active(){return f.record;}} as unknown as TenantRegistry;const factory:DataSourceFactory<ManagedDataSource>={async open(){throw Error('open failed');}};const router=new DataSourceRouter(policy,factory,registry,f.context,Date.now,budget);await assert.rejects(router.withTenant(async()=>1),/open failed/);assert.equal(budget.available,0);assert.throws(()=>budget.reserve('tenant_b','PROVISIONING'),/CAPACITY/);});
