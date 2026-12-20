// RESPONSIBILITY: Superadmin module artifact for superadmin-communication-notices-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { validateNoticeMetadata as validate, validateNoticeDate } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';
import { SuperadminCommunicationNoticesCreateConditionalNotices1796477800001 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796477800001-SuperadminCommunicationNotices-CreateConditionalNotices.js';

function runner(active:boolean,fail?:string){const calls:string[]=[];return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(fail&&sql.includes(fail))throw Error('mock failure');}}};}
test('normalizes title and message and preserves date-only or absent expiry',()=>{
  const result=validate('  Notice  ','  Message body  ','2028-02-29');
  assert.deepEqual(result,{title:'Notice',message:'Message body',validTill:'2028-02-29'});assert.ok(Object.isFrozen(result));
  assert.equal(validate('Notice','Message',undefined).validTill,null);assert.equal(validate('Notice','Message',null).validTill,null);
});
test('rejects invalid calendar dates and timezone coercion',()=>{
  for(const date of ['0000-01-01','2027-02-29','2026-02-30','2026-13-01','2026-1-01','2026-01-01T00:00:00Z',' 2026-01-01',42,null])assert.throws(()=>validateNoticeDate(date),/DATE_INVALID/);
  assert.equal(validateNoticeDate('0001-01-01'),'0001-01-01');assert.equal(validateNoticeDate('9999-12-31'),'9999-12-31');
});
test('rejects invalid text length and invalid PostgreSQL text encoding',()=>{
  for(const title of ['ab','   ','x'.repeat(121),'😀😀','ab\u0000c','abc\ud800',null])assert.throws(()=>validate(title,'Message',null),/TITLE_INVALID/);
  for(const message of ['1234','x'.repeat(4001),'abcde\udfff',false])assert.throws(()=>validate('Notice',message,null),/MESSAGE_INVALID/);
  assert.doesNotThrow(()=>validate('x'.repeat(120),'x'.repeat(4000),null));assert.doesNotThrow(()=>validate('😀😀😀','Message',null));
});
test('requires transaction before migration and rollback',async()=>{
  const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/transaction/);await assert.rejects(new Migration().down(f.q as never),/transaction/);assert.deepEqual(f.calls,[]);
});
test('schema uses one actor relation, date-only expiry and no persisted derived status',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);const ddl=f.calls[0];
  assert.match(ddl,/REFERENCES public\.users\(id\) ON DELETE RESTRICT/);assert.match(ddl,/valid_till date NULL/);assert.doesNotMatch(ddl,/\bstatus\s+text|posted_at|audience/);
  assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE')));
});
test('entity and migration constraints and indexes agree by name',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  const relativeEntityUrl = new URL('../../notices-repositories/superadmin-communication-notices-notice.entity.ts', import.meta.url);
  const directPath = fileURLToPath(relativeEntityUrl);
  const entityPath = existsSync(directPath)
    ? directPath
    : directPath.replace(/[\\/]dist[\\/]/, `${directPath.includes('\\') ? '\\' : '/'}src${directPath.includes('\\') ? '\\' : '/'}`);
  const entity=readFileSync(entityPath,'utf8');
  const names=[...entity.matchAll(/@Check\('([^']+)'/g),...entity.matchAll(/foreignKeyConstraintName:'([^']+)'/g),...entity.matchAll(/@Index\('([^']+)'/g)].map(m=>m[1]).sort();
  const ddl=[...f.calls.join('\n').matchAll(/(?:CONSTRAINT|CREATE INDEX) "((?:CHK|FK|IDX)_[^"]+)"/g)].map(m=>m[1]).sort();assert.equal(names.length,9);assert.deepEqual(names,ddl);
});
test('rollback locks before emptiness check and refuses nonempty evidence',async()=>{
  const f=runner(true,'Refusing to remove nonempty');await assert.rejects(new Migration().down(f.q as never),/mock failure/);assert.match(f.calls[0],/^LOCK TABLE/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));
});
