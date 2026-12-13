// RESPONSIBILITY: Disposable PostgreSQL verification of actual immutable balanced-journal DDL.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
const A='public.superadmin_accounting_ledger_accounts',J='public.superadmin_accounting_ledger_journals',E='public.superadmin_accounting_ledger_entries';
test('balanced immutable platform journal, scope, sealing and reversal',async()=>{
 const database=process.env.LIBRARY_PLATFORM_LEDGER_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const policy={masterDatabase:database,schemaVersion:'platform-ledger-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const ds=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 try{
  await ds.initialize();
  assert.equal((await ds.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await ds.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  assert.equal((await ds.runMigrations({transaction:'all'})).length,15);
  const gym=randomUUID(),other=randomUUID(),a=randomUUID(),b=randomUUID(),foreign=randomUUID(),usd=randomUUID(),original=randomUUID(),reversal=randomUUID();
  for(const [id,code] of [[gym,'LGR1'],[other,'LGR2']])await ds.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,$2,'Fixture library','Patna','DRAFT',0)",[id,code]);
  for(const [id,g,currency,code] of [[a,gym,'INR','A'],[b,gym,'INR','B'],[foreign,other,'INR','A'],[usd,gym,'USD','A']])await ds.query('INSERT INTO '+A+"(id,library_id,account_code,account_type,currency,status) VALUES ($1,$2,$3,'ASSET',$4,'ACTIVE')",[id,g,code,currency]);
  const journal=async(m,id,reverse=null)=>m.query('INSERT INTO '+J+"(id,library_id,journal_reference,currency,occurred_at,source_type,source_id,reversal_of_id) VALUES ($1,$2,$3,'INR',CURRENT_TIMESTAMP,'FIXTURE',$4,$5)",[id,gym,id,randomUUID(),reverse]);
  const line=async(m,id,account,direction,amount='100',g=gym,currency='INR')=>m.query('INSERT INTO '+E+'(id,library_id,journal_id,account_id,direction,amount_minor_units,currency) VALUES ($1,$2,$3,$4,$5,$6,$7)',[randomUUID(),g,id,account,direction,amount,currency]);
  const rejects=fn=>assert.rejects(fn,e=>e.code==='23514'||e.code==='23503'||e.code==='23505');
  await rejects(ds.transaction(async m=>{await journal(m,randomUUID())}));
  const unbalanced=randomUUID();await rejects(ds.transaction(async m=>{await journal(m,unbalanced);await line(m,unbalanced,a,'DEBIT');await line(m,unbalanced,b,'CREDIT','99')}));
  assert.equal((await ds.query('SELECT count(*)::int AS n FROM '+J+' WHERE id=$1',[unbalanced]))[0].n,0);
  for(const account of [foreign,usd])await rejects(ds.transaction(async m=>{const id=randomUUID();await journal(m,id);await line(m,id,a,'DEBIT');await line(m,id,account,'CREDIT')}));
  await rejects(ds.transaction(async m=>{const id=randomUUID();await journal(m,id);await line(m,id,a,'DEBIT');await line(m,id,a,'CREDIT')}));
  await rejects(ds.transaction(async m=>{const id=randomUUID();await journal(m,id);await line(m,id,a,'DEBIT');await line(m,id,b,'CREDIT');await m.query('SET CONSTRAINTS ALL IMMEDIATE');await line(m,id,a,'DEBIT')}));
  await ds.transaction(async m=>{await journal(m,original);await line(m,original,a,'DEBIT','9007199254740993');await line(m,original,b,'CREDIT','9007199254740993')});
  await rejects(ds.transaction(m=>line(m,original,a,'DEBIT')));
  await rejects(ds.query('UPDATE '+E+" SET amount_minor_units=1 WHERE journal_id=$1",[original]));
  await rejects(ds.query('DELETE FROM '+E+' WHERE journal_id=$1',[original]));
  await rejects(ds.query('UPDATE '+J+" SET journal_reference='CHANGED' WHERE id=$1",[original]));
  await rejects(ds.query('TRUNCATE '+E));
  await rejects(ds.query('UPDATE '+A+" SET account_type='LIABILITY' WHERE id=$1",[a]));
  await rejects(ds.transaction(async m=>{const id=randomUUID();await journal(m,id,original);await line(m,id,a,'CREDIT','1');await line(m,id,b,'DEBIT','1')}));
  await ds.query('UPDATE '+A+" SET status='INACTIVE' WHERE id=$1",[a]);
  await ds.transaction(async m=>{await journal(m,reversal,original);await line(m,reversal,a,'CREDIT','9007199254740993');await line(m,reversal,b,'DEBIT','9007199254740993')});
  await rejects(ds.transaction(async m=>{await journal(m,randomUUID(),original)}));
  assert.equal((await ds.query('SELECT count(*)::int AS n FROM '+E+' WHERE library_id=$1',[gym]))[0].n,4);
  await ds.undoLastMigration({transaction:'all'}); // empty additive audit evidence columns
  await assert.rejects(ds.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty/);
 }finally{if(ds.isInitialized)await ds.destroy()}
});
