// RESPONSIBILITY: Owner-local, offline source regression. No sibling imports or host files needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=[
  {
    "table": "superadmin_saas_subscriptions",
    "entity": "../../overview-repositories/superadmin-subscriptions-overview-subscription.entity.ts",
    "migration": "../../overview-migrations/1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.ts",
    "className": "SuperadminSubscriptionsOverviewSubscriptionEntity",
    "constraints": [
      "CHK_superadmin_saas_subscriptions_cycle",
      "CHK_superadmin_saas_subscriptions_status",
      "CHK_superadmin_saas_subscriptions_dates",
      "CHK_superadmin_saas_subscriptions_money",
      "CHK_superadmin_saas_subscriptions_grace",
      "CHK_superadmin_saas_subscriptions_discount",
      "CHK_superadmin_saas_subscriptions_revision",
      "CHK_superadmin_saas_subscriptions_retire",
      "IDX_superadmin_saas_subscriptions_library_id",
      "IDX_superadmin_saas_subscriptions_plan_id",
      "IDX_superadmin_saas_subscriptions_status",
      "IDX_superadmin_saas_subscriptions_expires_at",
      "UQ_superadmin_saas_subscriptions_current_library",
      "FK_superadmin_saas_subscriptions_libraries_library_id",
      "FK_superadmin_saas_subscriptions_plans_plan_id"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "library_id",
      "plan_id",
      "billing_cycle",
      "status",
      "starts_at",
      "expires_at",
      "renewal_date",
      "recurring_amount_minor",
      "currency",
      "grace_period_days",
      "auto_renewal",
      "discount_percent",
      "revision"
    ],
    "foreignKeys": [
      "FK_superadmin_saas_subscriptions_libraries_library_id",
      "FK_superadmin_saas_subscriptions_plans_plan_id"
    ]
  }
];
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('canonical owner class, table, and migration safety',()=>{
 for(const c of cases){
   const e=read(c.entity),m=read(c.migration);
   assert.ok(e.includes("export class "+c.className+" extends "),c.className);
   assert.ok(e.includes("@Entity('"+c.table+"')")||e.includes('@Entity("'+c.table+'")'),c.table);
   assert.ok(m.includes('isTransactionActive')&&m.includes('Refusing to drop nonempty '+c.table));
   assert.ok(!/import[^\n]*superadmin-modules\//.test(e),'no direct sibling imports');
   assert.ok(e.split('\n').length<=150);
 }
});
test('declared physical schema agrees with entity and migration',()=>{
 for(const c of cases){
   const e=read(c.entity),m=read(c.migration);
   for(const n of c.constraints){assert.ok(e.includes(n),n);assert.ok(m.includes(n),n);assert.ok(Buffer.byteLength(n)<=63,n);}
   for(const col of c.columns)assert.ok(m.includes(JSON.stringify('"'+col+'"').slice(1,-1)+' '),col);
   for(const fk of c.foreignKeys){assert.ok(e.includes('foreignKeyConstraintName')&&m.includes('ON DELETE RESTRICT'),fk);}
 }
});
