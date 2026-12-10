// RESPONSIBILITY: Host composition regression: cross-owner physical schema and master/tenant registration. Source only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../../../../',import.meta.url),read=p=>readFileSync(new URL(p.replace(/^backend\//,''),root),'utf8');
const schema=JSON.parse(read('database-architecture/entity-phase1/phase4/implemented-phase4-schema.json'));
test('three unique tables and profile no-table decision',()=>{assert.equal(schema.tables.length,3);assert.equal(new Set(schema.tables.map(t=>t.table)).size,3);assert.equal(schema.ownershipDecisions[0].disposition,'NOT_APPLICABLE_AS_SEPARATE_TABLE');});
test('named constraints and guarded rollback match entity/migration source',()=>{
  const names=schema.tables.flatMap(t=>[t.pk,...t.unique.map(x=>x.name),...t.checks.map(x=>x.name),...t.indexes.map(x=>x.name),...t.partial.map(x=>x.name),...t.fks.map(x=>x.name)]);
  assert.equal(new Set(names).size,names.length);assert.ok(names.every(n=>Buffer.byteLength(n)<=63));
  for(const t of schema.tables){const m=schema.migrations.find(x=>x.tables.includes(t.logical)),e=read(t.entity),sql=read(m.path);assert.equal(m.db,t.db);assert.ok(e.includes("@Entity('"+t.table+"')"));assert.ok(sql.includes('Refusing to drop nonempty '+t.table));for(const f of t.fks){assert.ok(e.includes(f.name)&&sql.includes(f.name));if(t.db==='TENANT_DB')assert.equal(f.target,'branches');}}
});
test('composite tenant FK and separate registrations',()=>{
  const t=schema.tables.find(x=>x.logical==='branch_manager_assignments'),p=schema.tables.find(x=>x.logical==='branches');assert.deepEqual(t.fks[0].cols,['library_id','branch_id']);assert.deepEqual(t.fks[0].targetCols,['library_id','id']);assert.ok(p.unique.some(x=>x.cols.join(',')==='library_id,id'));assert.ok(t.indexes.some(x=>x.cols[0]==='user_id'));
  const m=read('src/core/database/master-superadmin-schema.registry.ts'),n=read('src/core/database/tenant-schema.registry.ts');assert.ok(m.includes('SuperadminLibrariesOnboardingSetupOnboardingStateEntity')&&!m.includes('SuperadminBranchesOverviewBranchEntity'));assert.ok(n.includes('SuperadminBranchesOverviewBranchEntity')&&!n.includes('SuperadminLibrariesOnboardingSetupOnboardingStateEntity'));
});
