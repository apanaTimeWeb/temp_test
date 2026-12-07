// RESPONSIBILITY: Test dormant financial evidence DDL explicitly in an empty disposable master database; never activate it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import {SuperadminBillingInvoicesCreateConditionalFinancialEvidence1796476800001} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.js';
test('conditional receipt and credit tables reject every insert; explicit reversible test-only migration',async()=>{
 const database=process.env.LIBRARY_CONDITIONAL_EVIDENCE_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const policy={masterDatabase:database,schemaVersion:'conditional-evidence-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const ds=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 const tables=['superadmin_billing_payment_receipts','superadmin_billing_credit_notes'];
 try{
  await ds.initialize();
  assert.equal((await ds.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await ds.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  assert.equal((await ds.runMigrations({transaction:'all'})).length,15);
  for(const t of tables)assert.equal((await ds.query('SELECT to_regclass($1) AS name',['public.'+t]))[0].name,null);
  const migration=new SuperadminBillingInvoicesCreateConditionalFinancialEvidence1796476800001();
  await ds.transaction(async m=>{assert.ok(m.queryRunner?.isTransactionActive);await migration.up(m.queryRunner)});
  for(const t of tables){
   assert.equal((await ds.query('SELECT count(*)::int AS n FROM public.'+t))[0].n,0);
   await assert.rejects(ds.query('INSERT INTO public.'+t+' DEFAULT VALUES'),e=>e.code==='23514'&&e.message.includes('Financial evidence activation blocked'));
   await assert.rejects(ds.query('TRUNCATE public.'+t),e=>e.code==='23514'&&e.message.includes('Immutable financial evidence'));
  }
  await ds.transaction(async m=>{assert.ok(m.queryRunner?.isTransactionActive);await migration.down(m.queryRunner)});
  for(const t of tables)assert.equal((await ds.query('SELECT to_regclass($1) AS name',['public.'+t]))[0].name,null);
 }finally{if(ds.isInitialized)await ds.destroy()}
});
