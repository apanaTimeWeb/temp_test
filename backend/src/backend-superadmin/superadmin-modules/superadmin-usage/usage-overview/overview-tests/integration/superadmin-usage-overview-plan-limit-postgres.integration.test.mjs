// RESPONSIBILITY: Exercise real registered MASTER_DB plan limit reads in an opted-in disposable database only.
// FLOW: Validate test target -> run registered migrations -> seed scoped fixtures -> assert read results -> disconnect.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import {SuperadminUsageOverviewPlanLimitReadRepository as Repository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-plan-limit-read.repository.js';

test('registered master limits, tenant scope, active subscription and exact bigint',async()=>{
  const database=process.env.LIBRARY_USAGE_PLAN_LIMIT_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'phase7-plan-limit-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,source.migrations.length);
    const library=randomUUID(),other=randomUUID(),plan=randomUUID(),subscription=randomUUID(),actor=randomUUID();
    const insertLibrary="INSERT INTO public.libraries(id,code,name,city,status,timezone,revision) VALUES ($1,$2,'Test library','Test city','ACTIVE','Asia/Kolkata',1)";
    await source.query(insertLibrary,[library,'USAGE_A']);
    await source.query(insertLibrary,[other,'USAGE_B']);
    await source.query("INSERT INTO public.superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision,branch_limit,admin_limit,storage_limit_bytes) VALUES ($1,'Fixture plan','INR',9999,false,true,3,4,0,$2)",[plan,'9223372036854775807']);
    await source.query("INSERT INTO public.superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,recurring_amount_minor,currency,revision) VALUES ($1,$2,$3,'MONTHLY','ACTIVE',CURRENT_TIMESTAMP-INTERVAL '1 day',9999,'INR',2)",[subscription,library,plan]);
    // Test-only authorization fixture; no production RBAC or identity provider is bound.
    const repo=await Repository.bind(source,database,{authorize:async id=>id===library?{libraryId:id,actorId:actor}:null});
    const actual=await repo.read(library);
    assert.equal(actual.subscriptionId,subscription);
    assert.equal(actual.planId,plan);
    assert.equal(actual.subscriptionRevision,2);
    assert.equal(actual.planRevision,3);
    assert.deepEqual(actual.limits,{BRANCH:'4',ADMIN:'0',STAFF:null,MEMBER:null,STORAGE:'9223372036854775807',SMS:null,WHATSAPP:null});
    await assert.rejects(repo.read(other),/FORBIDDEN/);
    await source.query("UPDATE public.superadmin_saas_subscriptions SET status='EXPIRED',expires_at=CURRENT_TIMESTAMP WHERE id=$1",[subscription]);
    assert.equal(await repo.read(library),null);
  } finally {if(source.isInitialized)await source.destroy();}
});
