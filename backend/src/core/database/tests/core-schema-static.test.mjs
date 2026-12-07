// RESPONSIBILITY: Static committed-schema integrity tests; not an ORM/DB integration substitute.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../../../../', import.meta.url);
const read = p => readFileSync(new URL(p.replace(/^backend\//,''),root),'utf8');
const schema = JSON.parse(read('database-architecture/entity-phase1/core-entities/implemented-core-schema.json'));
const by = new Map(schema.tables.map((t,i)=>[t.logicalId,{...t,i}]));
const names = schema.tables.flatMap(t=>[t.pk,...t.unique.map(x=>x.name),...t.checks.map(x=>x.name),...t.indexes.map(x=>x.name),...t.partialUniqueIndexes.map(x=>x.name),...t.physicalForeignKeys.map(x=>x.name)]);
test('16 unique master-only table owners',()=>{assert.equal(by.size,16);assert.equal(new Set(schema.tables.map(t=>t.physicalName)).size,16);assert.ok(schema.tables.every(t=>t.placement==='MASTER_DB'&&t.owner));});
test('all names unique and <=63 bytes',()=>{assert.equal(new Set(names).size,names.length);assert.ok(names.every(n=>Buffer.byteLength(n)<=63));});
test('every physical FK references existing prior master table and column',()=>{for(const t of schema.tables)for(const f of t.physicalForeignKeys){const p=by.get(f.to);assert.ok(p&&p.i<by.get(t.logicalId).i);assert.ok(p.columns.some(c=>c.name===f.targetColumn));assert.ok(t.columns.some(c=>c.name===f.column));}});
test('logical UUIDs indexed and not physical FKs',()=>{for(const t of schema.tables)for(const f of t.logicalReferences){assert.ok(t.indexes.some(i=>i.columns[0]===f.column));assert.ok(!t.physicalForeignKeys.some(x=>x.column===f.column));}});
test('every immutable record has no mutable timestamps and a DDL mutation guard',()=>{for(const t of schema.tables.filter(t=>t.immutable)){assert.ok(!t.columns.some(c=>['updated_at','deleted_at'].includes(c.name)));const m=schema.migrations.find(m=>m.tables.includes(t.logicalId));assert.ok(read(m.path).includes('BEFORE UPDATE OR DELETE OR TRUNCATE'));}});
test('entity and migration names/columns agree and no unguarded rollback',()=>{for(const t of schema.tables){const e=read(t.entityPath),m=schema.migrations.filter(m=>m.tables.includes(t.logicalId)).map(m=>read(m.path)).join('\n');assert.ok(e.includes('@Entity('+JSON.stringify(t.physicalName)+')'));assert.ok(e.split('\n').length<=150);assert.ok(m.includes('Refusing to drop nonempty '+t.physicalName));for(const c of t.columns)assert.ok(m.includes(JSON.stringify('"'+c.name+'"').slice(1,-1)+' ')||m.includes('"'+c.name+'" '),c.name);}});
test('separate explicit master registration and disabled autosync',()=>{const d=read('src/core/database/typeorm-master-data-source.ts');assert.ok(d.includes('synchronize: false'));const s=read('src/core/database/master-schema.registry.ts');for(const t of schema.tables)assert.ok(s.includes(t.className));for(const m of schema.migrations)assert.ok(s.includes(m.className));assert.ok(schema.migrations.every((m,i)=>m.stream==='MASTER_DB'&&(i===0||m.timestamp>schema.migrations[i-1].timestamp)));});
