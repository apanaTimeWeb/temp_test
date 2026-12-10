// RESPONSIBILITY: Owner-local, offline source regression. No sibling imports or host files needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=[
  {
    "table": "branches",
    "entity": "../../overview-repositories/superadmin-branches-overview-branch.entity.ts",
    "migration": "../../overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.ts",
    "className": "SuperadminBranchesOverviewBranchEntity",
    "constraints": [
      "CHK_branches_code",
      "CHK_branches_name",
      "CHK_branches_city",
      "CHK_branches_capacity",
      "CHK_branches_status",
      "CHK_branches_revision",
      "UQ_branches_library_id_code",
      "UQ_branches_library_id_id",
      "IDX_branches_library_id_status",
      "IDX_branches_library_id_created_at"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "library_id",
      "code",
      "name",
      "city",
      "state",
      "address",
      "postal_code",
      "phone",
      "email",
      "opening_date",
      "working_hours",
      "weekly_holidays",
      "capacity",
      "status",
      "revision"
    ],
    "foreignKeys": []
  },
  {
    "table": "branch_manager_assignments",
    "entity": "../../overview-repositories/superadmin-branches-overview-manager-assignment.entity.ts",
    "migration": "../../overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.ts",
    "className": "SuperadminBranchesOverviewManagerAssignmentEntity",
    "constraints": [
      "CHK_branch_manager_assignments_interval",
      "CHK_branch_manager_assignments_reason",
      "IDX_branch_manager_assignments_library_id_branch_id_starts_at",
      "IDX_branch_manager_assignments_user_id",
      "IDX_branch_manager_assignments_library_id_user_id",
      "UQ_branch_manager_assignments_active",
      "FK_branch_manager_assignments_branches_library_id_branch_id"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "library_id",
      "branch_id",
      "user_id",
      "starts_at",
      "ends_at",
      "reason"
    ],
    "foreignKeys": [
      "FK_branch_manager_assignments_branches_library_id_branch_id"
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
