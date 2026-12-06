// RESPONSIBILITY: Host-composed persistence integration, disposable MASTER_DB only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMasterDataSource} from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
test('invoice draft and line scope, currency and financial guards',async()=>{
  const database=process.env.LIBRARY_INVOICES_TEST_DB;
  assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
  assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
  const policy={masterDatabase:database,schemaVersion:'phase6-draft-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
  const s=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
  try{
    await s.initialize();
    assert.equal((await s.query('SELECT current_database() AS n'))[0].n,database);
    assert.equal((await s.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
    assert.equal((await s.runMigrations({transaction:'all'})).length,15);
    const lib=randomUUID(),other=randomUUID(),plan=randomUUID(),sub=randomUUID(),invoice=randomUUID(),item=randomUUID();
    for(const [id,code] of [[lib,'INV1'],[other,'INV2']])await s.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,$2,'Draft library','Patna','DRAFT',0)",[id,code]);
    await s.query("INSERT INTO public.superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision) VALUES ($1,'Plan','INR',10000,false,true,0)",[plan]);
    await s.query("INSERT INTO public.superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,recurring_amount_minor,currency,revision) VALUES ($1,$2,$3,'MONTHLY','DRAFT',CURRENT_TIMESTAMP,10000,'INR',0)",[sub,lib,plan]);
    const inv="INSERT INTO public.superadmin_billing_invoices(id,library_id,subscription_id,currency,amount_minor,subtotal_minor,discount_minor,tax_minor,revision) VALUES ($1,$2,$3,'INR',$4,10000,0,0,0)";
    await s.query(inv,[invoice,lib,sub,10000]);
    await assert.rejects(s.query(inv,[randomUUID(),other,sub,10000]),e=>e.code==='23503');
    await assert.rejects(s.query(inv,[randomUUID(),lib,sub,9999]),e=>e.code==='23514');
    await assert.rejects(s.query("UPDATE public.superadmin_billing_invoices SET payment_status='Paid' WHERE id=$1",[invoice]),e=>e.code==='23514');
    const line="INSERT INTO public.superadmin_billing_invoice_items(id,invoice_id,library_id,description,quantity,unit_rate_minor,line_amount_minor,currency) VALUES ($1,$2,$3,'Service',2.5,4000,$4,$5)";
    await s.query(line,[item,invoice,lib,10000,'INR']);
    await assert.rejects(s.query(line,[randomUUID(),invoice,other,10000,'INR']),e=>e.code==='23503');
    await assert.rejects(s.query(line,[randomUUID(),invoice,lib,10000,'USD']),e=>e.code==='23503');
    await assert.rejects(s.query(line,[randomUUID(),invoice,lib,9999,'INR']),e=>e.code==='23514');
    await assert.rejects(s.query("DELETE FROM public.superadmin_billing_invoices WHERE id=$1",[invoice]),e=>e.code==='23503');
    await s.undoLastMigration({transaction:'all'}); // empty additive audit evidence columns
    await s.undoLastMigration({transaction:'all'}); // empty platform accounting ledger
    await assert.rejects(s.undoLastMigration({transaction:'all'}),/Refusing to drop nonempty/);
  }finally{if(s.isInitialized)await s.destroy();}
});
