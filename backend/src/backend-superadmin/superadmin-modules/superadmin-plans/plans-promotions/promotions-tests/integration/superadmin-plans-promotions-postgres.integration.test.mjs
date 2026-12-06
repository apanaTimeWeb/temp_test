// RESPONSIBILITY: Owning feature's isolated PostgreSQL integration test; explicit empty disposable DB only.
// Host DataSource is a test composition boundary; no sibling feature imports or shared fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import {SuperadminPlansPromotionsReadService as ReadService} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-read.service.js';
import {SuperadminPlansPromotionsWriteRepository as WriteRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';
import {CoreIdempotencyTransactionRepository} from '../../../../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {SuperadminPlansPromotionsWriteService as WriteService} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-write.service.js';
test("promotion bounded percentage and canonical uniqueness",async()=>{
  const database=process.env.LIBRARY_PROMOTIONS_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'wet-feature-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try {
    await source.initialize();
    assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
    assert.equal((await source.runMigrations({transaction:'all'})).length,14);
    const promoSql="INSERT INTO public.superadmin_saas_promotions(id,code,active,discount_kind,discount_percent,revision) VALUES ($1,'SAVE10',true,'PERCENT',$2,0)";
    const percent=randomUUID();
    await source.query(promoSql,[percent,'10.0000']);
    await assert.rejects(source.query(promoSql,[randomUUID(),'101']),e=>e.code==='23514');
    await assert.rejects(source.query(promoSql,[randomUUID(),'20']),e=>e.code==='23505');
    // Production compiled read service, real SQL; only authorization is a test double.
    const firstId=percent,secondId=randomUUID(),retired=randomUUID(),actor=randomUUID();
    await source.query("INSERT INTO public.superadmin_saas_promotions(id,code,active,discount_kind,discount_amount_minor,currency,max_uses,revision) VALUES ($1,'FIXED1',true,'FIXED',$2,'INR',0,0)",[secondId,'9223372036854775807']);
    await source.query("INSERT INTO public.superadmin_saas_promotions(id,code,active,discount_kind,discount_percent,revision) VALUES ($1,'RETIRED1',false,'PERCENT',1,0)",[retired]);
    await source.query("UPDATE public.superadmin_saas_promotions SET deleted_at=now() WHERE id=$1",[retired]);
    const reads=new ReadService(source,database,{async authorize(_operation,promotionId){return {actorId:actor,allowed:true,promotionId};}});
    const expected=[firstId,secondId].sort();
    const first=await reads.list({limit:1});
    assert.deepEqual(first.items.map(x=>x.id),[expected[0]]);
    assert.equal(first.nextAfterId,expected[0]);
    const last=await reads.list({limit:1,afterId:first.nextAfterId});
    assert.deepEqual(last.items.map(x=>x.id),[expected[1]]);
    assert.equal(last.nextAfterId,null);
    const exact=await reads.detail(secondId);
    assert.equal(exact.discountAmountMinor,'9223372036854775807');
    assert.equal(exact.maxUses,0);
    assert.equal(exact.discountPercent,null);
    const percentage=await reads.detail(firstId);
    assert.equal(percentage.discountPercent,'10.0000');
    assert.equal(percentage.discountAmountMinor,null);
    assert.equal(await reads.detail(retired),null);
    let checks=0;
    const revoked=new ReadService(source,database,{async authorize(_operation,promotionId){return {actorId:actor,allowed:++checks===1,promotionId};}});
    await assert.rejects(revoked.detail(secondId),/PROMOTIONS.READ.FORBIDDEN/);
    assert.equal(checks,2);
    assert.equal((await reads.detail(secondId)).id,secondId,'pool remains usable after denied result');
    // Conditional repository harness only: disposable database, no production command registration.
    const writes=new WriteRepository(database);
    const draft={code:'WRITEREPO',description:null,active:true,discount_kind:'FIXED',discount_amount_minor:'9223372036854775807',currency:'INR',discount_percent:null,expires_at:new Date('2030-01-01T00:00:00Z'),max_uses:0};
    const inserted=await source.transaction('READ COMMITTED',manager=>writes.insert(manager,draft));
    assert.equal(inserted.revision,0);
    const locked=await source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,inserted.id,0));
    assert.equal(locked.id,inserted.id);
    assert.equal(locked.discountAmountMinor,'9223372036854775807');
    const attempts=await Promise.allSettled([
      source.transaction('READ COMMITTED',manager=>writes.replace(manager,inserted.id,0,{...draft,description:'Revision A'})),
      source.transaction('READ COMMITTED',manager=>writes.replace(manager,inserted.id,0,{...draft,description:'Revision B'}))
    ]);
    assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
    const loser=attempts.find(x=>x.status==='rejected');
    assert.match(String(loser.reason),/PROMOTIONS.REVISION.CONFLICT/);
    assert.equal((await reads.detail(inserted.id)).revision,1);
    await assert.rejects(source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,inserted.id,0)),/PROMOTIONS.REVISION.CONFLICT/);
    await assert.rejects(source.transaction('READ COMMITTED',manager=>writes.lockCurrent(manager,retired,0)),/PROMOTIONS.REVISION.CONFLICT/);
    let rolledBackId;
    await assert.rejects(source.transaction('READ COMMITTED',async manager=>{
      const receipt=await writes.insert(manager,{...draft,code:'ROLLBACK1'});
      rolledBackId=receipt.id;
      throw Error('TEST_INTENTIONAL_ROLLBACK');
    }),/TEST_INTENTIONAL_ROLLBACK/);
    assert.equal(await reads.detail(rolledBackId),null);
    // Actual retry/repository/command composition; authority, policy and audit effect are TEST FIXTURES ONLY.
    // A random scope exists solely to exercise the existing retry UUID contract, not to define a platform scope.
    const commandActor=randomUUID(),commandScope=randomUUID(),commandRequest=randomUUID();
    await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Command test actor',$2,'ACTIVE',0)",[commandActor,commandActor+'@example.invalid']);
    const retry=await CoreIdempotencyTransactionRepository.bind(source,database);
    let rejectEffects=false,lastEffectId;
    const auth={async authorize(target){return {actorId:commandActor,scopeKey:commandScope,requestId:commandRequest,allowed:true,operation:target.operation,resourceId:target.id};}};
    const policy={async check(tx){assert.equal(tx.queryRunner.isTransactionActive,true);return true;}};
    const effects={async record(tx,{receipt}){
      assert.equal(tx.queryRunner.isTransactionActive,true);
      lastEffectId=randomUUID();
      await tx.query("INSERT INTO public.audit_logs(id,actor_id,operation,occurred_at,outcome,resource_type,resource_id,request_id) VALUES ($1,$2,'TEST_ONLY_COMMAND',CURRENT_TIMESTAMP,'TEST_FIXTURE',$3,$4,$5)",[lastEffectId,commandActor,'TEST_ONLY_PROMOTIONS',receipt.id,commandRequest]);
      return !rejectEffects;
    }};
    const commands=new WriteService(writes,auth,retry,policy,effects);
    const commandDraft={code:'COMMAND1',description:null,active:true,discount_kind:'FIXED',discount_amount_minor:'9223372036854775807',currency:'INR',discount_percent:null,expires_at:new Date('2030-01-01T00:00:00Z'),max_uses:0},commandKey=randomUUID();
    const [commandA,commandB]=await Promise.all([commands.create(commandKey,commandDraft),commands.create(commandKey,commandDraft)]);
    assert.deepEqual(commandA,commandB);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM public.superadmin_saas_promotions WHERE id=$1",[commandA.id]))[0].n,1);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM public.audit_logs WHERE actor_id=$1 AND resource_id=$2",[commandActor,commandA.id]))[0].n,1);
    await assert.rejects(commands.create(commandKey,{...commandDraft,description:'Changed command promotion'}),/FINGERPRINT_CONFLICT/);
    const replacementKey=randomUUID(),replacement={...commandDraft,description:'Changed command promotion'};
    const replaced=await commands.replace(commandA.id,0,replacementKey,replacement);
    assert.equal(replaced.revision,1);
    assert.deepEqual(await commands.replace(commandA.id,0,replacementKey,replacement),replaced);
    await assert.rejects(commands.replace(commandA.id,0,randomUUID(),replacement),/REVISION_CONFLICT/);
    const rollbackKey=randomUUID(),rollbackDraft={...commandDraft,code:'COMMANDROLLBACK'};
    const beforeCount=(await source.query("SELECT count(*)::int AS n FROM public.superadmin_saas_promotions"))[0].n;
    rejectEffects=true;
    await assert.rejects(commands.create(rollbackKey,rollbackDraft),/EFFECTS_REQUIRED/);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM public.superadmin_saas_promotions"))[0].n,beforeCount);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM public.audit_logs WHERE id=$1",[lastEffectId]))[0].n,0);
    assert.equal((await source.query("SELECT count(*)::int AS n FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND idempotency_key=$3",[commandActor,commandScope,rollbackKey]))[0].n,0);
    rejectEffects=false;
    assert.equal((await commands.create(rollbackKey,rollbackDraft)).revision,0);
  } finally {if(source.isInitialized)await source.destroy();}
});
