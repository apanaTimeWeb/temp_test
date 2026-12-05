// RESPONSIBILITY: Actual PostgreSQL concurrent retry and draft scope test, explicit disposable DB only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import {CoreIdempotencyTransactionRepository} from '../../../../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {SuperadminBillingInvoicesDraftCreateService} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-draft-create.service.js';
import {SuperadminBillingInvoicesWriteRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.js';
import {SuperadminBillingInvoicesReadRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-read.repository.js';
test('concurrent retries, conflict, rollback, and same-library read',async()=>{
 const database=process.env.LIBRARY_INVOICE_DRAFT_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const policy={masterDatabase:database,schemaVersion:'phase6-draft-persistence-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const s=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 try{
  await s.initialize();
  assert.equal((await s.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await s.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  assert.equal((await s.runMigrations({transaction:'all'})).length,14);
  const actor=randomUUID(),library=randomUUID(),other=randomUUID(),key=randomUUID();
  await s.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Fixture actor',$2,'ACTIVE',0)",[actor,actor+'@example.invalid']);
  for(const [id,code] of [[library,'DRF1'],[other,'DRF2']])await s.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,$2,'Fixture library','Patna','DRAFT',0)",[id,code]);
  const auth={async authorize(libraryId){return {actorId:actor,libraryId}},async supportsCurrency(c){return c==='INR'}};
  const retry=await CoreIdempotencyTransactionRepository.bind(s,database),writer=new SuperadminBillingInvoicesWriteRepository();
  const service=new SuperadminBillingInvoicesDraftCreateService(auth,retry,writer);
  const reader=new SuperadminBillingInvoicesReadRepository(s,database,auth);
  const draft={currency:'INR',subtotalMinor:'100',discountMinor:'0',taxMinor:'0',amountMinor:'100',cgstMinor:null,sgstMinor:null,igstMinor:null,lines:[{description:'Fixture service',quantity:'1',unitRateMinor:'100',lineAmountMinor:'100',currency:'INR'}]};
  const [a,b]=await Promise.all([service.create(library,null,key,draft),service.create(library,null,key,draft)]);
  assert.deepEqual(a,b);assert.equal((await s.query('SELECT count(*)::int AS n FROM public.superadmin_billing_invoices WHERE library_id=$1',[library]))[0].n,1);
  assert.equal((await s.query('SELECT count(*)::int AS n FROM public.superadmin_billing_invoice_items WHERE invoice_id=$1 AND library_id=$2',[a.id,library]))[0].n,1);
  await assert.rejects(service.create(library,null,key,{...draft,lines:[{...draft.lines[0],description:'Changed'}]}),/FINGERPRINT_CONFLICT/);
  const got=await reader.findDraft(library,a.id);assert.equal(got?.id,a.id);assert.equal(got?.draft.amountMinor,'100');
  assert.equal(await reader.findDraft(other,a.id),null);
  const badKey=randomUUID();
  await assert.rejects(service.create(library,randomUUID(),badKey,draft),/SUBSCRIPTION_UNAVAILABLE/);
  assert.equal((await s.query('SELECT count(*)::int AS n FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND idempotency_key=$3',[actor,library,badKey]))[0].n,0);
  const recovered=await service.create(library,null,badKey,draft);assert.notEqual(recovered.id,a.id);
  assert.equal((await s.query('SELECT count(*)::int AS n FROM public.superadmin_billing_invoices WHERE library_id=$1',[library]))[0].n,2);
 }finally{if(s.isInitialized)await s.destroy();}
});
