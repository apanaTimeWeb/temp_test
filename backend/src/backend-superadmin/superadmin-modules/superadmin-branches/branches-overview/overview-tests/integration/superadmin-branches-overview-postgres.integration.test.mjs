// RESPONSIBILITY: Explicitly opted-in empty disposable tenant DB; never production.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createTenantDataSource} from '../../../../../../../dist/core/database/typeorm-tenant-data-source.js';
test('tenant branch constraints and guarded rollback',async()=>{
  const database=process.env.LIBRARY_TENANT_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_tenant_[a-z0-9_]{1,32}$/);
  const gym=randomUUID(),other=randomUUID(),branch=randomUUID(),user=randomUUID();
  const policy={masterDatabase:'library_test_master',schemaVersion:'phase4',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const ds=createTenantDataSource(policy,{libraryId:gym,databaseIdentifier:database,status:'MIGRATING',attemptId:randomUUID(),revision:0,schemaVersion:null,verifiedAt:null},{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try{
    await ds.initialize();assert.equal((await ds.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await ds.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
    assert.equal((await ds.runMigrations({transaction:'all'})).length,2);assert.equal(ds.entityMetadatas.length,2);
    await ds.undoLastMigration({transaction:'all'});await ds.undoLastMigration({transaction:'all'});assert.equal((await ds.runMigrations({transaction:'all'})).length,2);
    await ds.query("INSERT INTO public.branches(id,library_id,code,name,city,status,revision) VALUES ($1,$2,'BR1','Test Branch','Patna','active',0)",[branch,gym]);
    await assert.rejects(ds.query("INSERT INTO public.branches(id,library_id,code,name,city,status,revision) VALUES ($1,$2,'BR1','Duplicate','Patna','active',0)",[randomUUID(),gym]));
    await assert.rejects(ds.query("INSERT INTO public.branch_manager_assignments(id,library_id,branch_id,user_id,starts_at) VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP)",[randomUUID(),other,branch,user]));
    await assert.rejects(ds.query("INSERT INTO public.branches(id,library_id,code,name,city,status,revision) VALUES ($1,$2,'BR2','Foreign Tenant','Patna','active',0)",[randomUUID(),other]));
    const assignment=randomUUID();
    await ds.query("INSERT INTO public.branch_manager_assignments(id,library_id,branch_id,user_id,starts_at) VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP)",[assignment,gym,branch,user]);
    await assert.rejects(ds.query("INSERT INTO public.branch_manager_assignments(id,library_id,branch_id,user_id,starts_at) VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP)",[randomUUID(),gym,branch,randomUUID()]));
    await assert.rejects(ds.query("UPDATE public.branch_manager_assignments SET ends_at=starts_at WHERE id=$1",[assignment]));
    await assert.rejects(ds.query("UPDATE public.branch_manager_assignments SET deleted_at=CURRENT_TIMESTAMP WHERE id=$1",[assignment]));
    await assert.rejects(ds.query("UPDATE public.branch_manager_assignments SET user_id=$1 WHERE id=$2",[randomUUID(),assignment]));
    await assert.rejects(ds.query("DELETE FROM public.branch_manager_assignments WHERE id=$1",[assignment]));
    await assert.rejects(ds.query("TRUNCATE public.branch_manager_assignments"));
    await ds.query("UPDATE public.branch_manager_assignments SET ends_at=starts_at+interval '1 second',updated_at=CURRENT_TIMESTAMP WHERE id=$1",[assignment]);
    await assert.rejects(ds.query("UPDATE public.branch_manager_assignments SET ends_at=NULL WHERE id=$1",[assignment]));
    await ds.query("INSERT INTO public.branch_manager_assignments(id,library_id,branch_id,user_id,starts_at) SELECT $1,library_id,branch_id,$2,ends_at FROM public.branch_manager_assignments WHERE id=$3",[randomUUID(),randomUUID(),assignment]);
    await assert.rejects(ds.undoLastMigration({transaction:'all'}),/Refusing to remove tenant integrity guards from nonempty schema/);
  }finally{if(ds.isInitialized)await ds.destroy();}
});
