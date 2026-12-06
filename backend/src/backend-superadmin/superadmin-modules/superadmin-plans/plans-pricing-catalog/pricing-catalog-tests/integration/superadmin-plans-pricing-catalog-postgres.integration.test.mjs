// RESPONSIBILITY: Owning feature's isolated PostgreSQL integration test; explicit empty disposable DB only.
// Host DataSource is a test composition boundary; no sibling feature imports or shared fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import {SuperadminPlansPricingCatalogReadService as ReadService} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-read.service.js';
import {SuperadminPlansPricingCatalogWriteRepository as WriteRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
test("plan nonnegative minor units and trial coherence",async()=>{
  const database=process.env.LIBRARY_PLANS_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'wet-feature-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,14);
    const plan=randomUUID();
    const planSql="INSERT INTO public.superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision) VALUES ($1,'Plan','INR',$2,false,true,0)";
    await source.query(planSql,[plan,'9999']);
    await assert.rejects(source.query(planSql,[randomUUID(),'-1']),e=>e.code==='23514');
    await assert.rejects(source.query("UPDATE public.superadmin_saas_plans SET free_trial=true WHERE id=$1",[plan]),e=>e.code==='23514');
    // Production compiled read service, real SQL; only authorization is a test double.
    const firstId=plan,secondId=randomUUID(),retired=randomUUID(),actor=randomUUID();
    await source.query(planSql,[secondId,'9223372036854775807']);
    await source.query(planSql,[retired,'100']);
    await source.query("UPDATE public.superadmin_saas_plans SET active=false,deleted_at=now() WHERE id=$1",[retired]);
    const reads=new ReadService(source,database,{async authorize(_operation,planId){return {actorId:actor,allowed:true,planId};}});
    const expected=[firstId,secondId].sort();
    const first=await reads.list({limit:1});
    assert.deepEqual(first.items.map(x=>x.id),[expected[0]]);
    assert.equal(first.nextAfterId,expected[0]);
    const last=await reads.list({limit:1,afterId:first.nextAfterId});
    assert.deepEqual(last.items.map(x=>x.id),[expected[1]]);
    assert.equal(last.nextAfterId,null);
    const exact=await reads.detail(secondId);
    assert.equal(exact.monthlyMinor,'9223372036854775807');
    assert.equal(exact.yearlyMinor,null);
    assert.equal(exact.branchLimit,null);
    assert.equal(await reads.detail(retired),null);
    let checks=0;
    const revoked=new ReadService(source,database,{async authorize(_operation,planId){return {actorId:actor,allowed:++checks===1,planId};}});
    await assert.rejects(revoked.detail(secondId),/PLANS.READ.FORBIDDEN/);
    assert.equal(checks,2);
    assert.equal((await reads.detail(secondId)).id,secondId,'pool remains usable after denied result');
    // Conditional repository harness only: disposable database, no production command registration.
    const writes=new WriteRepository(database);
    const draft={name:'Repository plan',currency:'INR',monthly_minor:'9223372036854775807',yearly_minor:null,half_yearly_minor:null,branch_limit:null,member_limit:0,admin_limit:null,staff_limit:null,sms_credits:null,whatsapp_credits:null,storage_limit_bytes:null,api_access:null,export_access:null,advanced_reports:null,free_trial:null,trial_days:null,backup_policy:null,support_level:null,tier_type:null,is_popular:false,active:true};
    const inserted=await source.transaction('READ COMMITTED',manager=>writes.insert(manager,draft));
    assert.equal(inserted.revision,0);
    const locked=await source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,inserted.id,0));
    assert.equal(locked.id,inserted.id);
    assert.equal(locked.monthlyMinor,'9223372036854775807');
    const attempts=await Promise.allSettled([
      source.transaction('READ COMMITTED',manager=>writes.replace(manager,inserted.id,0,{...draft,name:'Revision A'})),
      source.transaction('READ COMMITTED',manager=>writes.replace(manager,inserted.id,0,{...draft,name:'Revision B'}))
    ]);
    assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
    const loser=attempts.find(x=>x.status==='rejected');
    assert.match(String(loser.reason),/PLANS.REVISION.CONFLICT/);
    assert.equal((await reads.detail(inserted.id)).revision,1);
    await assert.rejects(source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,inserted.id,0)),/PLANS.REVISION.CONFLICT/);
    await assert.rejects(source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,retired,0)),/PLANS.REVISION.CONFLICT/);
    let rolledBackId;
    await assert.rejects(source.transaction('READ COMMITTED',async manager=>{
      const receipt=await writes.insert(manager,{...draft,name:'Rollback plan'});
      rolledBackId=receipt.id;
      throw Error('TEST_INTENTIONAL_ROLLBACK');
    }),/TEST_INTENTIONAL_ROLLBACK/);
    assert.equal(await reads.detail(rolledBackId),null);
  } finally {if(source.isInitialized)await source.destroy();}
});
