// RESPONSIBILITY: Destructive-by-design tests confined to explicitly opted-in, empty disposable PostgreSQL DB.
// The test creates tables and test data; never point it at a live database. No automatic drop of populated data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMasterDataSource } from '../../dist/core/database/typeorm-master-data-source.js';
import { TypeOrmMasterRegistryStore } from '../../dist/core/tenant-registry/repositories/core-master-tenant-registry.repository.js';
import { TenantRegistry } from '../../dist/core/database/tenant-registry.js';

test('core schema, named FK, scoped registry CAS, append-only guards and safe down',async()=>{
  const database=process.env.LIBRARY_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'core-cohort-1-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,11);
    const { readFileSync }=await import('node:fs');
    const schema=JSON.parse(readFileSync(new URL('../../database-architecture/entity-phase1/core-entities/implemented-core-schema.json',import.meta.url),'utf8'));
    for(const t of schema.tables){
      const result=await source.query("SELECT conname FROM pg_constraint WHERE conrelid=to_regclass($1)",['public.'+t.physicalName]);
      const names=new Set(result.map(x=>x.conname));
      for(const name of [t.pk,...t.unique.map(x=>x.name),...t.checks.map(x=>x.name),...t.physicalForeignKeys.map(x=>x.name)])assert.ok(names.has(name),name);
      const idx=new Set((await source.query("SELECT indexname FROM pg_indexes WHERE schemaname='public' AND tablename=$1",[t.physicalName])).map(x=>x.indexname));
      for(const name of [...t.indexes.map(x=>x.name),...t.partialUniqueIndexes.map(x=>x.name)])assert.ok(idx.has(name),name);
      const metadata=source.entityMetadatas.find(x=>x.tableName===t.physicalName);
      assert.ok(metadata,t.physicalName);
      assert.deepEqual(metadata.columns.map(x=>x.databaseName).sort(),t.columns.map(x=>x.name).sort());
    }
    // Verify reversible empty-schema rollback, then restore schema before test data.
    for(let i=0;i<11;i++)await source.undoLastMigration({transaction:'all'});
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('migrations')"))[0].n,0);
    assert.equal((await source.runMigrations({transaction:'all'})).length,11);
    const library=randomUUID(),actor=randomUUID(),attempt=randomUUID(),db='tenant_integration_a';
    await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Test actor',$2,'ACTIVE',0)",[actor,actor+'@example.invalid']);
    await source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'TST1','Test library','Test city','DRAFT',0)",[library]);
    await assert.rejects(source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'TST1','Duplicate','Test city','DRAFT',0)",[randomUUID()]));
    await assert.rejects(source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'TST2','Missing timezone','Test city','ACTIVE',0)",[randomUUID()]));
    const store=await TypeOrmMasterRegistryStore.bind(source,database);
    const requested=await store.registerRequested(library,db,attempt,actor);
    assert.equal(requested.status,'REQUESTED');assert.equal(await store.ownerOfDatabase(db),library);
    const registry=new TenantRegistry(store,policy);
    await assert.rejects(registry.active(library));
    const provisioning=await registry.transition(requested,'PROVISIONING');
    await assert.rejects(registry.transition(requested,'PROVISIONING'));
    assert.equal((await registry.transition(provisioning,'MIGRATING')).status,'MIGRATING');
    assert.equal((await store.get(library)).revision,2);
    assert.equal((await source.query('SELECT count(*)::int AS n FROM public.tenant_provisioning_attempts WHERE library_id=$1',[library]))[0].n,3);
    assert.equal((await source.query('SELECT count(*)::int AS n FROM public.audit_logs WHERE library_id=$1',[library]))[0].n,3);
    await assert.rejects(source.query('UPDATE public.tenant_database_registries SET database_identifier=$1 WHERE library_id=$2',['other_db',library]));
    await assert.rejects(source.query('DELETE FROM public.tenant_database_registries WHERE library_id=$1',[library]));
    await assert.rejects(source.query("UPDATE public.audit_logs SET outcome='FAILED' WHERE library_id=$1",[library]));
    await assert.rejects(source.query("DELETE FROM public.audit_logs WHERE library_id=$1",[library]));
    await assert.rejects(source.query('TRUNCATE public.audit_logs'));
    await assert.rejects(source.query("INSERT INTO public.role_user_assignments(id,role_id,user_id) VALUES ($1,$2,$3)",[randomUUID(),randomUUID(),actor]));
    await source.query("INSERT INTO public.idempotency_keys(id,actor_id,tenant_scope_key,endpoint_key,idempotency_key,request_fingerprint,status) VALUES ($1,$2,'platform','test',$3,$4,'PENDING')",[randomUUID(),actor,randomUUID(),'a'.repeat(64)]);
    await source.query("INSERT INTO public.superadmin_libraries_onboarding_setups(id,library_id,created_by_id,library_name,address,city,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision) VALUES ($1,$2,$3,'Test library','Test address','Patna',10,'A',$4::jsonb,$5::jsonb,'overview',0)",[randomUUID(),library,actor,JSON.stringify([{name:'Morning',start:'08:00',end:'12:00'}]),JSON.stringify([{name:'Monthly',days:30,priceMinor:'100000',currency:'INR'}])]);
    await assert.rejects(source.query("INSERT INTO public.superadmin_libraries_onboarding_setups(id,created_by_id,library_name,address,city,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision) VALUES ($1,$2,'Test library','Test address','Patna',0,'A','[]','[]','overview',0)",[randomUUID(),actor]));
    // Phase 5: committed schema metadata and actual PostgreSQL integrity behavior.
    const p5=JSON.parse(readFileSync(new URL('../../database-architecture/entity-phase1/phase5/implemented-phase5-schema.json',import.meta.url),'utf8'));
    for(const t of p5.tables){
      const metadata=source.entityMetadatas.find(x=>x.tableName===t.physicalName);
      assert.ok(metadata,t.physicalName);
      assert.deepEqual(metadata.columns.map(x=>x.databaseName).sort(),t.columns.map(x=>x.name).sort());
      const constraints=new Set((await source.query('SELECT conname FROM pg_constraint WHERE conrelid=to_regclass($1)',['public.'+t.physicalName])).map(x=>x.conname));
      const indexes=new Set((await source.query("SELECT indexname FROM pg_indexes WHERE schemaname='public' AND tablename=$1",[t.physicalName])).map(x=>x.indexname));
      for(const c of [t.pk,...t.checks.map(x=>x.name),...t.unique.map(x=>x.name),...t.physicalForeignKeys.map(x=>x.name)])assert.ok(constraints.has(c),c);
      for(const c of t.indexes)assert.ok(indexes.has(c.name),c.name);
    }
    const plan=randomUUID();
    const planSql="INSERT INTO public.superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision) VALUES ($1,'Plan','INR',$2,false,true,0)";
    await source.query(planSql,[plan,'9999']);
    await assert.rejects(source.query(planSql,[randomUUID(),'-1']),e=>e.code==='23514');
    await assert.rejects(source.query("UPDATE public.superadmin_saas_plans SET free_trial=true WHERE id=$1",[plan]),e=>e.code==='23514');
    const promoSql="INSERT INTO public.superadmin_saas_promotions(id,code,active,discount_kind,discount_percent,revision) VALUES ($1,'SAVE10',true,'PERCENT',$2,0)";
    await source.query(promoSql,[randomUUID(),'10.0000']);
    await assert.rejects(source.query(promoSql,[randomUUID(),'101']),e=>e.code==='23514');
    await assert.rejects(source.query(promoSql,[randomUUID(),'20']),e=>e.code==='23505');
    const subSql="INSERT INTO public.superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,recurring_amount_minor,currency,revision) VALUES ($1,$2,$3,'MONTHLY','ACTIVE',CURRENT_TIMESTAMP,$4,$5,0)";
    const sub=randomUUID();
    await source.query(subSql,[sub,library,plan,'9999','INR']);
    await assert.rejects(source.query(subSql,[randomUUID(),library,plan,'9999','INR']),e=>e.code==='23505');
    await assert.rejects(source.query(subSql,[randomUUID(),randomUUID(),plan,'9999','INR']),e=>e.code==='23503');
    await assert.rejects(source.query("UPDATE public.superadmin_saas_subscriptions SET currency=NULL WHERE id=$1",[sub]),e=>e.code==='23514');
    await assert.rejects(source.query("DELETE FROM public.superadmin_saas_plans WHERE id=$1",[plan]),e=>e.code==='23503');
    await assert.rejects(source.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty/);
  } finally {if(source.isInitialized)await source.destroy();}
});
