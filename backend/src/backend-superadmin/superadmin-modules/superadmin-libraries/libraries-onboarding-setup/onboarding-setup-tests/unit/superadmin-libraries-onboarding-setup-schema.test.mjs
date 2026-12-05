// RESPONSIBILITY: Owner-local, offline source regression. No sibling imports or host files needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=[
  {
    "table": "superadmin_libraries_onboarding_setups",
    "entity": "../../onboarding-setup-repositories/superadmin-libraries-onboarding-setup-onboarding-state.entity.ts",
    "migration": "../../onboarding-setup-migrations/1796475552644-SuperadminLibrariesOnboardingSetup-CreateDrafts.ts",
    "className": "SuperadminLibrariesOnboardingSetupOnboardingStateEntity",
    "constraints": [
      "CHK_superadmin_libraries_onboarding_setups_seats",
      "CHK_superadmin_libraries_onboarding_setups_prefix",
      "CHK_superadmin_libraries_onboarding_setups_revision",
      "CHK_superadmin_libraries_onboarding_setups_name",
      "CHK_superadmin_libraries_onboarding_setups_address",
      "CHK_superadmin_libraries_onboarding_setups_city",
      "CHK_superadmin_libraries_onboarding_setups_shifts",
      "CHK_superadmin_libraries_onboarding_setups_plans",
      "CHK_superadmin_libraries_onboarding_setups_workflow",
      "IDX_superadmin_libraries_onboarding_setups_library_id",
      "IDX_superadmin_libraries_onboarding_setups_created_by_id",
      "FK_superadmin_libraries_onboarding_setups_libraries_library_id",
      "FK_superadmin_libraries_onboarding_setups_users_created_by_id"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "library_id",
      "created_by_id",
      "library_name",
      "address",
      "city",
      "gst",
      "seat_count",
      "seat_prefix",
      "shift_draft",
      "plan_draft",
      "workflow_view",
      "revision"
    ],
    "foreignKeys": [
      "FK_superadmin_libraries_onboarding_setups_libraries_library_id",
      "FK_superadmin_libraries_onboarding_setups_users_created_by_id"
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
