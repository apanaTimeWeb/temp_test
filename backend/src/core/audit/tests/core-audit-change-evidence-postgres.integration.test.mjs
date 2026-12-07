// RESPONSIBILITY: Real PostgreSQL additive migration and audit evidence regression; disposable DB only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMasterDataSource } from '../../../../dist/core/database/typeorm-master-data-source.js';
import { CoreAuditAppendRepository } from '../../../../dist/core/audit/repositories/core-audit-append.repository.js';
test('preserve legacy rows, append redacted evidence, enforce immutability and rollback guard',async()=>{
 const database=process.env.LIBRARY_AUDIT_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const policy={masterDatabase:database,schemaVersion:'audit-change-evidence-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const source=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 try{
  await source.initialize();
  assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0,'test database public schema must be empty');
  assert.equal((await source.runMigrations({transaction:'all'})).length,15);
  await source.undoLastMigration({transaction:'all'});
  const actor=randomUUID(),legacy=randomUUID(),resource=randomUUID(),request=randomUUID();
  await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Fixture actor',$2,'ACTIVE',0)",[actor,actor+'@example.invalid']);
  await source.query("INSERT INTO public.audit_logs(id,actor_id,operation,occurred_at,outcome) VALUES ($1,$2,'LEGACY_FIXTURE',CURRENT_TIMESTAMP,'SUCCESS')",[legacy,actor]);
  assert.equal((await source.runMigrations({transaction:'all'})).length,1);
  const old=(await source.query('SELECT actor_role,old_value,new_value,ip_address,operation FROM public.audit_logs WHERE id=$1',[legacy]))[0];
  assert.deepEqual(old,{actor_role:null,old_value:null,new_value:null,ip_address:null,operation:'LEGACY_FIXTURE'});
  const repository=new CoreAuditAppendRepository(database,{active:'boolean',revision:'int32'});
  const change={actorId:actor,actorRole:'TEST_ROLE',operation:'TEST_MUTATION',resourceType:'TEST_RESOURCE',resourceId:resource,requestId:request,libraryId:null,ipAddress:'2001:db8::1',oldValue:{active:false,revision:0,password:'SECRET'},newValue:{active:true,revision:1,password:'SECRET'}};
  let rolledBack;
  await assert.rejects(source.transaction('READ COMMITTED',async manager=>{rolledBack=await repository.append(manager,change);throw Error('TEST_ROLLBACK');}),/TEST_ROLLBACK/);
  assert.equal((await source.query('SELECT count(*)::int AS n FROM public.audit_logs WHERE id=$1',[rolledBack]))[0].n,0);
  const id=await source.transaction('READ COMMITTED',manager=>repository.append(manager,change));
  const result=(await source.query('SELECT actor_role,old_value,new_value,host(ip_address) AS ip FROM public.audit_logs WHERE id=$1',[id]))[0];
  assert.deepEqual(result,{actor_role:'TEST_ROLE',old_value:{active:false,revision:0},new_value:{active:true,revision:1},ip:'2001:db8::1'});
  await assert.rejects(source.query('UPDATE public.audit_logs SET actor_role=$1 WHERE id=$2',['CHANGED',id]));
  await assert.rejects(source.query('DELETE FROM public.audit_logs WHERE id=$1',[id]));
  await assert.rejects(source.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty audit change evidence/);
  assert.equal((await source.query('SELECT count(*)::int AS n FROM public.audit_logs WHERE id=$1',[id]))[0].n,1);
 }finally{if(source.isInitialized)await source.destroy();}
});
