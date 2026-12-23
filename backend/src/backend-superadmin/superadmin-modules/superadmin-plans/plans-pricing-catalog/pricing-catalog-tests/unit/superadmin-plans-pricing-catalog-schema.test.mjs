// RESPONSIBILITY: Owner-local, offline source regression. No sibling imports or host files needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=[
  {
    "table": "superadmin_saas_plans",
    "entity": "../../pricing-catalog-repositories/superadmin-plans-pricing-catalog-pricing-plan.entity.ts",
    "migration": "../../pricing-catalog-migrations/1796476200001-SuperadminPlansPricingCatalog-CreatePlans.ts",
    "className": "SuperadminPlansPricingCatalogPricingPlanEntity",
    "constraints": [
      "CHK_superadmin_saas_plans_name",
      "CHK_superadmin_saas_plans_currency",
      "CHK_superadmin_saas_plans_money",
      "CHK_superadmin_saas_plans_limits",
      "CHK_superadmin_saas_plans_trial",
      "CHK_superadmin_saas_plans_backup",
      "CHK_superadmin_saas_plans_support",
      "CHK_superadmin_saas_plans_tier",
      "CHK_superadmin_saas_plans_revision",
      "CHK_superadmin_saas_plans_retire",
      "IDX_superadmin_saas_plans_active",
      "IDX_superadmin_saas_plans_created_at"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "name",
      "currency",
      "monthly_minor",
      "yearly_minor",
      "half_yearly_minor",
      "branch_limit",
      "member_limit",
      "admin_limit",
      "staff_limit",
  "seat_limit",
  "locker_limit",
      "sms_credits",
      "whatsapp_credits",
      "trial_days",
      "storage_limit_bytes",
      "api_access",
      "export_access",
      "advanced_reports",
      "free_trial",
      "backup_policy",
      "support_level",
      "tier_type",
      "is_popular",
      "active",
      "revision"
    ],
    "foreignKeys": []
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
   const e=read(c.entity),m=read(c.migration)+'\n'+read('../../pricing-catalog-migrations/1796600000070-SuperadminPlansPricingCatalog-AddSeatAndLockerLimits.ts');
   for(const n of c.constraints){assert.ok(e.includes(n),n);assert.ok(m.includes(n),n);assert.ok(Buffer.byteLength(n)<=63,n);}
   for(const col of c.columns)assert.ok(m.includes(JSON.stringify('"'+col+'"').slice(1,-1)+' ')||m.includes('"'+col+'" '),col);
   for(const fk of c.foreignKeys){assert.ok(e.includes('foreignKeyConstraintName')&&m.includes('ON DELETE RESTRICT'),fk);}
 }
});
