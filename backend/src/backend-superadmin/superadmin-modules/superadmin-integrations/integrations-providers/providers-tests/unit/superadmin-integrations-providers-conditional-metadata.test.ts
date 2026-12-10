// RESPONSIBILITY: Superadmin module artifact for superadmin-integrations-providers-conditional-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-migrations/1796477700001-SuperadminIntegrationsProviders-CreateConditionalProviderMetadata.js';
import { validateProviderMetadata } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-domain/superadmin-integrations-providers-metadata.domain.js';

function runner(active:boolean, fail?:string) {
  const calls:string[]=[];
  return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(fail && sql.includes(fail))throw Error('mock failure');}}};
}
test('accepts frontend provider vocabulary',()=>{
  for(const c of ['payment','messaging','email','storage','hardware','biometric'])
    for(const e of ['Production','Sandbox']) for(const s of ['connected','disconnected','test_mode','degraded'])
      assert.doesNotThrow(()=>validateProviderMetadata('razorpay',c,e,s));
});
test('rejects filter pseudo-category, malformed keys and unknown states',()=>{
  for(const x of [['a','all','Production','connected'],['../key','payment','Production','connected'],['a','payment','production','connected'],['a','payment','Sandbox','unknown']])
    assert.throws(()=>validateProviderMetadata(x[0],x[1],x[2],x[3]),/INVALID/);
});
test('transaction required before SQL',async()=>{
  const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/transaction/);await assert.rejects(new Migration().down(f.q as never),/transaction/);assert.deepEqual(f.calls,[]);
});
test('DDL prevents secrets and all writes, including truncate',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  assert.match(f.calls[0],/CHECK \(credential_ref IS NULL\)/);assert.match(f.calls[0],/UNIQUE \(provider_key, environment\)/);
  assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE')));
});
test('rollback locks before checking data; failure prevents drops',async()=>{
  const f=runner(true,'Refusing to remove nonempty');await assert.rejects(new Migration().down(f.q as never),/mock failure/);
  assert.match(f.calls[0],/^LOCK TABLE/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));
});
test('entity and migration named checks and unique constraint match',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  const entity=readFileSync(new URL('../../providers-repositories/superadmin-integrations-providers-provider.entity.ts',import.meta.url),'utf8');
  const names=[...entity.matchAll(/@(?:Check|Unique)\('([^']+)'/g)].map(m=>m[1]).sort();
  const ddl=[...f.calls[0].matchAll(/CONSTRAINT "((?:CHK|UQ)_[^"]+)"/g)].map(m=>m[1]).sort();
  assert.equal(names.length,8);assert.deepEqual(names,ddl);
});
