// RESPONSIBILITY: Destructive-by-design tests confined to explicitly opted-in, empty disposable PostgreSQL DB.
// The test creates tables and test data; never point it at a live database. No automatic drop of populated data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMasterDataSource } from '../../../../dist/core/database/typeorm-master-data-source.js';
import { TypeOrmMasterRegistryStore } from '../../../../dist/core/tenant-registry/repositories/core-master-tenant-registry.repository.js';
import { TenantRegistry } from '../../../../dist/core/database/tenant-registry.js';

test('platform composition, core FK, scoped registry CAS, append-only guards and safe down',async()=>{
  const database=process.env.LIBRARY_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'core-cohort-1-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,15);
    const { readFileSync }=await import('node:fs');
    const schema=JSON.parse(readFileSync(new URL('../../../../database-architecture/entity-phase1/core-entities/implemented-core-schema.json',import.meta.url),'utf8'));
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
    for(let i=0;i<15;i++)await source.undoLastMigration({transaction:'all'});
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('migrations')"))[0].n,0);
    assert.equal((await source.runMigrations({transaction:'all'})).length,15);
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
    // Phase 5: committed schema metadata and actual PostgreSQL integrity behavior.
    const p5=JSON.parse(readFileSync(new URL('../../../../database-architecture/entity-phase1/phase5/implemented-phase5-schema.json',import.meta.url),'utf8'));
    for(const t of p5.tables){
      const metadata=source.entityMetadatas.find(x=>x.tableName===t.physicalName);
      assert.ok(metadata,t.physicalName);
      assert.deepEqual(metadata.columns.map(x=>x.databaseName).sort(),t.columns.map(x=>x.name).sort());
      const constraints=new Set((await source.query('SELECT conname FROM pg_constraint WHERE conrelid=to_regclass($1)',['public.'+t.physicalName])).map(x=>x.conname));
      const indexes=new Set((await source.query("SELECT indexname FROM pg_indexes WHERE schemaname='public' AND tablename=$1",[t.physicalName])).map(x=>x.indexname));
      for(const c of [t.pk,...t.checks.map(x=>x.name),...t.unique.map(x=>x.name),...t.physicalForeignKeys.map(x=>x.name)])assert.ok(constraints.has(c),c);
      for(const c of t.indexes)assert.ok(indexes.has(c.name),c.name);
    }
    // The seven empty master feature migrations and empty additive audit migration are undone before checking the populated core table guard.
    for(let i=0;i<8;i++)await source.undoLastMigration({transaction:'all'});
    await assert.rejects(source.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty/);
  } finally {if(source.isInitialized)await source.destroy();}
});
