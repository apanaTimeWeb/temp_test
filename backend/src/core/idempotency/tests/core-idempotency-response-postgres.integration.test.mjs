// Disposable database only. No production route or permission contract is established by this fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../dist/core/database/typeorm-master-data-source.js';
import {CoreIdempotencyTransactionRepository} from '../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
test('complete successful response is durable and replayed once under concurrent retries',async()=>{
 const database=process.env.LIBRARY_IDEMPOTENCY_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const dbPolicy={masterDatabase:database,schemaVersion:'response-replay-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const source=createMasterDataSource(dbPolicy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 try{
  await source.initialize();
  assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  assert.equal((await source.runMigrations({transaction:'all'})).length,15);
  const actorId=randomUUID(),scopeKey=randomUUID(),key=randomUUID(),requestId=randomUUID();
  await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Fixture actor',$2,'ACTIVE',0)",[actorId,actorId+'@example.invalid']);
  const repo=await CoreIdempotencyTransactionRepository.bind(source,database);
  const identity={actorId,scopeKey,operation:'fixture.response.create',key,fingerprint:'a'.repeat(64)};
  const body={success:true,message:'Fixture updated',requestId,data:{id:actorId,revision:1},statusCode:200};
  const response={statusCode:200,body};
  const policy={approve(r){return r.statusCode===200&&r.body.requestId===requestId&&Object.keys(r.body.data).sort().join(',')==='id,revision'&&r.body.data.id===actorId&&r.body.data.revision===1;}};
  const work=async tx=>{const rows=await tx.query('WITH changed AS (UPDATE public.users SET revision=revision+1 WHERE id=$1 RETURNING revision) SELECT revision FROM changed',[actorId]);assert.equal(rows[0].revision,1);return response;};
  const results=await Promise.all([repo.runResponse(identity,policy,work),repo.runResponse(identity,policy,work)]);
  assert.equal(results.filter(r=>r.replayed).length,1);
  for(const result of results)assert.deepEqual(JSON.parse(JSON.stringify(result.value)),response);
  assert.equal((await source.query('SELECT revision FROM public.users WHERE id=$1',[actorId]))[0].revision,1);
  const record=(await source.query('SELECT response_status,response_payload FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND idempotency_key=$3',[actorId,scopeKey,key]))[0];
  assert.deepEqual(record,{response_status:200,response_payload:body});
  await assert.rejects(repo.runResponse({...identity,fingerprint:'b'.repeat(64)},policy,work),/PAYLOAD_MISMATCH/);
  const rollbackKey=randomUUID();
  await assert.rejects(repo.runResponse({...identity,key:rollbackKey},policy,async tx=>{await tx.query('UPDATE public.users SET revision=revision+1 WHERE id=$1',[actorId]);return {...response,body:{...body,data:{...body.data,secret:'not-approved'}}};}),/NOT_APPROVED/);
  assert.equal((await source.query('SELECT revision FROM public.users WHERE id=$1',[actorId]))[0].revision,1);
  assert.equal((await source.query('SELECT count(*)::int AS n FROM public.idempotency_keys WHERE actor_id=$1 AND idempotency_key=$2',[actorId,rollbackKey]))[0].n,0);
 }finally{if(source.isInitialized)await source.destroy();}
});
