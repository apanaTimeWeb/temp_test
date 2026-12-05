// RESPONSIBILITY: Owning feature's isolated PostgreSQL integration test; explicit empty disposable DB only.
// Host DataSource is a test composition boundary; no sibling feature imports or shared fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
test("onboarding draft constraints",async()=>{
  const database=process.env.LIBRARY_ONBOARDING_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'wet-feature-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,14);
    const library=randomUUID();
    await source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'WET1','Test library','Test city','DRAFT',0)",[library]);
    const actor=randomUUID();
    await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Test actor',$2,'ACTIVE',0)",[actor,actor+'@example.invalid']);
    await source.query("INSERT INTO public.superadmin_libraries_onboarding_setups(id,library_id,created_by_id,library_name,address,city,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision) VALUES ($1,$2,$3,'Test library','Test address','Patna',10,'A',$4::jsonb,$5::jsonb,'overview',0)",[randomUUID(),library,actor,JSON.stringify([{name:'Morning',start:'08:00',end:'12:00'}]),JSON.stringify([{name:'Monthly',days:30,priceMinor:'100000',currency:'INR'}])]);
    await assert.rejects(source.query("INSERT INTO public.superadmin_libraries_onboarding_setups(id,created_by_id,library_name,address,city,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision) VALUES ($1,$2,'Test library','Test address','Patna',0,'A','[]','[]','overview',0)",[randomUUID(),actor]));
  } finally {if(source.isInitialized)await source.destroy();}
});
