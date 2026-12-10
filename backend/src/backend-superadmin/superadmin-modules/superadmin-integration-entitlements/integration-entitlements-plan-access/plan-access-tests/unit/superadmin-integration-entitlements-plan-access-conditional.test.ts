// RESPONSIBILITY: Superadmin module artifact for superadmin-integration-entitlements-plan-access-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-migrations/1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.js';
import { validatePlanProviderMetadata as validate } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-domain/superadmin-integration-entitlements-plan-access-metadata.domain.js';

const plan='00000000-0000-4000-8000-000000000001',provider='00000000-0000-4000-8000-000000000002';
function runner(active:boolean,fail?:string) {
  const calls:string[]=[];
  return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(fail && sql.includes(fail))throw Error('mock failure');}}};
}
test('validates literal allow and deny metadata without granting access',()=>{
  for(const allowed of [true,false]){const value=validate(plan,provider,allowed,0);assert.deepEqual(value,{planId:plan,providerId:provider,allowed,revision:0});assert.ok(Object.isFrozen(value));}
});
test('rejects frontend aliases and provider keys as database identities',()=>{
  for(const [p,v] of [['plan_free',provider],[plan,'razorpay'],[plan,null]])assert.throws(()=>validate(p,v,true,0),/ID_INVALID/);
});
test('rejects coercion and invalid revision boundaries',()=>{
  for(const v of [null,0,'false',1])assert.throws(()=>validate(plan,provider,v,0),/ALLOWED_INVALID/);
  for(const v of [-1,1.5,2147483648,'1',NaN])assert.throws(()=>validate(plan,provider,false,v),/REVISION_INVALID/);
  assert.equal(validate(plan,provider,false,2147483647).revision,2147483647);
});
test('requires transaction before migration or rollback SQL',async()=>{
  const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/transaction/);await assert.rejects(new Migration().down(f.q as never),/transaction/);assert.deepEqual(f.calls,[]);
});
test('DDL requires both parent identities, denies by default, and prevents all writes',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  assert.match(f.calls[0],/REFERENCES public\.superadmin_saas_plans\(id\) ON DELETE RESTRICT/);
  assert.match(f.calls[0],/REFERENCES public\.superadmin_integrations_integration_providers\(id\) ON DELETE RESTRICT/);
  assert.match(f.calls[0],/UNIQUE \(plan_id,provider_id\)/);assert.match(f.calls[0],/allowed boolean NOT NULL DEFAULT FALSE/);
  assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE')));
});
test('rollback locks before emptiness check, failure prevents drops',async()=>{
  const f=runner(true,'Refusing to remove nonempty');await assert.rejects(new Migration().down(f.q as never),/mock failure/);assert.match(f.calls[0],/^LOCK TABLE/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));
});
test('entity and DDL agree on named checks, unique and foreign keys',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);
  const entity=readFileSync(new URL('../../plan-access-repositories/superadmin-integration-entitlements-plan-access-entitlement.entity.ts',import.meta.url),'utf8');
  const names=[...entity.matchAll(/@(?:Check|Unique)\('([^']+)'/g),...entity.matchAll(/foreignKeyConstraintName:'([^']+)'/g)].map(m=>m[1]).sort();
  const ddl=[...f.calls[0].matchAll(/CONSTRAINT "((?:CHK|UQ|FK)_[^"]+)"/g)].map(m=>m[1]).sort();assert.equal(names.length,5);assert.deepEqual(names,ddl);
});
