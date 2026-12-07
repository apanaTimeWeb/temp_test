// RESPONSIBILITY: Host composition regression across distinct owners; source only, not PostgreSQL verification.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root=new URL('../../../../',import.meta.url);
const read=p=>readFileSync(new URL(p.replace(/^backend\//,''),root),'utf8');
const schema=JSON.parse(read('database-architecture/entity-phase1/phase5/implemented-phase5-schema.json'));
test('three sole master owners, names and registration',()=>{
 const names=schema.tables.flatMap(t=>[t.pk,...t.checks.map(c=>c.name),...t.unique.map(c=>c.name),...t.indexes.map(c=>c.name),...t.physicalForeignKeys.map(c=>c.name)]);
 assert.equal(schema.tables.length,3);assert.equal(new Set(names).size,names.length);assert.ok(names.every(n=>Buffer.byteLength(n)<=63));
 const r=read('src/core/database/master-superadmin-schema.registry.ts');
 const tenant=read('src/core/database/tenant-schema.registry.ts');
 for(const t of schema.tables){assert.ok(r.includes(t.className)&&r.includes(t.migrationClass));assert.ok(!tenant.includes(t.className));assert.equal(t.db,'MASTER_DB');}
});
test('entity and DDL agree, constraints and guarded reverse migrations',()=>{
 for(const t of schema.tables){
 const e=read(t.entityPath),m=read(t.migrationPath)+(t.logical==='saas_subscriptions'&&schema.phase6AdditiveDependency?read(schema.phase6AdditiveDependency.path):'');
 assert.ok(e.includes('@Entity('+JSON.stringify(t.physicalName)+')'));assert.ok(e.split('\n').length<=150);
 assert.ok(m.includes('Refusing to drop nonempty '+t.physicalName)&&m.includes('isTransactionActive'));
 for(const c of t.columns)assert.ok(m.includes(JSON.stringify('"'+c.name+'"').slice(1,-1)+' '),c.name);
 for(const c of [...t.checks,...t.unique,...t.indexes,...t.physicalForeignKeys])assert.ok(e.includes(c.name)&&m.includes(c.name),c.name);
 }
});
test('monetary storage is integer, subscriptions reference both owners',()=>{
 const sub=schema.tables.find(t=>t.logical==='saas_subscriptions');
 assert.deepEqual(sub.physicalForeignKeys.map(f=>f.target).sort(),['libraries','superadmin_saas_plans']);
 for(const t of schema.tables)for(const c of t.columns.filter(c=>c.name.endsWith('_minor')))assert.equal(c.type,'bigint');
 assert.ok(sub.indexes.some(i=>i.unique&&i.where.includes("status IN")));
});
