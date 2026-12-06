// RESPONSIBILITY: Owning feature's isolated PostgreSQL integration test; explicit empty disposable DB only.
// Host DataSource is a test composition boundary; no sibling feature imports or shared fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
test("subscription current uniqueness, restrictive FK and paired money",async()=>{
  const database=process.env.LIBRARY_SUBSCRIPTIONS_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'wet-feature-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,15);
    const library=randomUUID();
    await source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'WET1','Test library','Test city','DRAFT',0)",[library]);
    const plan=randomUUID();
    await source.query("INSERT INTO public.superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision) VALUES ($1,'Fixture plan','INR',9999,false,true,0)",[plan]);
    const subSql="INSERT INTO public.superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,recurring_amount_minor,currency,revision) VALUES ($1,$2,$3,'MONTHLY','ACTIVE',CURRENT_TIMESTAMP,$4,$5,0)";
    const sub=randomUUID();
    await source.query(subSql,[sub,library,plan,'9999','INR']);
    await assert.rejects(source.query(subSql,[randomUUID(),library,plan,'9999','INR']),e=>e.code==='23505');
    await assert.rejects(source.query(subSql,[randomUUID(),randomUUID(),plan,'9999','INR']),e=>e.code==='23503');
    await assert.rejects(source.query("UPDATE public.superadmin_saas_subscriptions SET currency=NULL WHERE id=$1",[sub]),e=>e.code==='23514');
    await assert.rejects(source.query("DELETE FROM public.superadmin_saas_plans WHERE id=$1",[plan]),e=>e.code==='23503');
    await source.undoLastMigration({transaction:'all'}); // empty additive audit evidence columns
    await source.undoLastMigration({transaction:'all'}); // empty platform accounting ledger
    await source.undoLastMigration({transaction:'all'}); // empty invoice draft tables
    await source.undoLastMigration({transaction:'all'}); // unused invoice reference key
    await assert.rejects(source.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty/);
  } finally {if(source.isInitialized)await source.destroy();}
});
