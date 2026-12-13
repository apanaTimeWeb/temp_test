// RESPONSIBILITY: Superadmin module artifact for superadmin-api-access-keys-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SuperadminApiAccessKeysCreateConditionalMetadata1796477700003 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-migrations/1796477700003-SuperadminApiAccessKeys-CreateConditionalMetadata.js';
import { createCandidateKeyMaterial as create, matchesCandidateKeyDigest as match, isCandidateKeyTimeEligible as eligible } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-domain/superadmin-api-access-keys-key-material.domain.js';

function runner(active:boolean,fail?:string) {
  const calls:string[]=[];
  return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(fail && sql.includes(fail))throw Error('mock failure');}}};
}
test('generates high-entropy key material with a separate digest and prefix',()=>{
  const a=create(),b=create();assert.match(a.plainTextSecret,/^pk_v1_[A-Za-z0-9_-]{43}$/);
  assert.equal(Buffer.from(a.plainTextSecret.slice(6),'base64url').length,32);
  assert.match(a.keyHash,/^[0-9a-f]{64}$/);assert.equal(a.keyPrefix,a.plainTextSecret.slice(0,12));
  assert.notEqual(a.plainTextSecret,b.plainTextSecret);assert.notEqual(a.keyHash,b.keyHash);assert.ok(Object.isFrozen(a));
});
test('verifies digest and rejects other keys or malformed input',()=>{
  const a=create(),b=create();assert.equal(match(a.plainTextSecret,a.keyHash),true);assert.equal(match(b.plainTextSecret,a.keyHash),false);
  for(const s of [null,{},'short',a.plainTextSecret+'x'])assert.equal(match(s,a.keyHash),false);
  for(const h of [null,{},'f'.repeat(63),'g'.repeat(64),a.keyHash.toUpperCase()])assert.equal(match(a.plainTextSecret,h),false);
});
test('fails closed at expiry, revocation, invalid status and invalid timestamps',()=>{
  assert.equal(eligible('active',null,null,100),true);assert.equal(eligible('expiring_soon',null,101,100),true);
  for(const a of [['active',null,100,100],['revoked',100,null,100],['active',100,null,100],['expiring_soon',null,null,100],['unknown',null,null,100],['active',null,NaN,100],['active',null,null,NaN],['active',null,null,-1]])assert.equal(eligible(...a as [unknown,unknown,unknown,unknown]),false);
});
test('requires transaction before DDL and rollback',async()=>{
  const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/transaction/);await assert.rejects(new Migration().down(f.q as never),/transaction/);assert.deepEqual(f.calls,[]);
});
test('schema contains no plaintext secret, validates lifecycle and blocks writes',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);const ddl=f.calls[0];
  assert.doesNotMatch(ddl,/plain_text|plaintext|raw_key|secret text/i);assert.match(ddl,/key_hash char\(64\) NOT NULL/);
  assert.match(ddl,/ip_allowlist cidr\[\] NOT NULL/);assert.match(ddl,/UNIQUE \(rotated_from_id\)/);assert.match(ddl,/ON DELETE RESTRICT/);
  assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE')));
});
test('entity hides digest by default and matches named SQL constraints',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  const entity=readFileSync(new URL('../../keys-repositories/superadmin-api-access-keys-api-key.entity.ts',import.meta.url),'utf8');
  assert.match(entity,/name:'key_hash',type:'char',length:64,select:false/);
  const names=[...entity.matchAll(/@(?:Check|Unique)\('([^']+)'/g),...entity.matchAll(/foreignKeyConstraintName:'([^']+)'/g)].map(m=>m[1]).sort();
  const ddl=[...f.calls[0].matchAll(/CONSTRAINT "((?:CHK|UQ|FK)_[^"]+)"/g)].map(m=>m[1]).sort();assert.equal(names.length,16);assert.deepEqual(names,ddl);
});
test('rollback locks first and prevents drop when evidence exists',async()=>{
  const f=runner(true,'Refusing to remove nonempty');await assert.rejects(new Migration().down(f.q as never),/mock failure/);assert.match(f.calls[0],/^LOCK TABLE/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));
});
