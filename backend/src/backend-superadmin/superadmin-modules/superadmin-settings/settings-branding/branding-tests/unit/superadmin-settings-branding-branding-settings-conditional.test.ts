// RESPONSIBILITY: Superadmin module artifact for superadmin-settings-branding-branding-settings-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { validateMetadata as validate } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-domain/superadmin-settings-branding-branding-settings-metadata.domain.js';
import { SuperadminSettingsBrandingCreateConditionalBranding1796477900002 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796477900002-SuperadminSettingsBranding-CreateConditionalBranding.js';

const sample={"displayName":"Library OS","primaryColor":"#FACC15","revision":0};
function runner(active:boolean,fail=false){const sql:string[]=[];return {sql,q:{isTransactionActive:active,query:async(s:string)=>{sql.push(s);if(fail&&s.includes('Refusing to remove nonempty'))throw Error('nonempty');}}};}
test('accepts only the documented candidate metadata shape',()=>{const result=validate(sample);assert.deepEqual(result,sample);assert.ok(Object.isFrozen(result));assert.throws(()=>validate({...sample,unexpected:'secret'}),/SHAPE_INVALID/);});
test('rejects invalid fields and never invokes getters',()=>{for(const [k,v] of [["displayName",{}],["primaryColor",{}],["revision",{}]])assert.throws(()=>validate({...sample,[String(k)]:v}),/METADATA_INVALID/);let invoked=false;const x={...sample};Object.defineProperty(x,"displayName",{get(){invoked=true;return null;}});assert.throws(()=>validate(x),/METADATA_INVALID/);assert.equal(invoked,false);});
test('requires transaction before DDL or rollback',async()=>{const r=runner(false);await assert.rejects(new Migration().up(r.q as never),/transaction/);await assert.rejects(new Migration().down(r.q as never),/transaction/);assert.deepEqual(r.sql,[]);});
test('entity and migration constraint names agree; writes blocked',async()=>{const r=runner(true);await new Migration().up(r.q as never);const src=readFileSync(new URL('../../branding-repositories/superadmin-settings-branding-branding-settings.entity.ts',import.meta.url),'utf8');const expected=[...new Set([...src.matchAll(/@(?:Check|Unique|Index)\("([^"]+)"/g),...src.matchAll(/"foreignKeyConstraintName":"([^"]+)"/g)].map(m=>m[1]))].sort();const actual=[...r.sql.join('\n').matchAll(/(?:CONSTRAINT|CREATE INDEX) "((?:CHK|UQ|IDX|FK)_[^"]+)"/g)].map(m=>m[1]).sort();assert.deepEqual(expected,actual);assert.ok(r.sql.some(x=>x.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(r.sql.some(x=>x.includes('BEFORE TRUNCATE')));});
test('rollback locks first and refuses nonempty metadata',async()=>{const r=runner(true,true);await assert.rejects(new Migration().down(r.q as never),/nonempty/);assert.match(r.sql[0],/^LOCK TABLE/);assert.ok(!r.sql.some(x=>x.startsWith('DROP ')));});
