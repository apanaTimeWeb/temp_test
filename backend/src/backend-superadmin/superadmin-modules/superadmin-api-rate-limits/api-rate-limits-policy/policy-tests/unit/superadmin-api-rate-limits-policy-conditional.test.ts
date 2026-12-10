// RESPONSIBILITY: Superadmin module artifact for superadmin-api-rate-limits-policy-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-migrations/1796477700004-SuperadminApiRateLimitsPolicy-CreateConditionalPolicy.js';
import { validateRatePolicy as validate } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-domain/superadmin-api-rate-limits-policy-metadata.domain.js';

function runner(active:boolean,fail?:string) {
  const calls:string[]=[];
  return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(fail && sql.includes(fail))throw Error('mock failure');}}};
}
test('normalizes exact frontend quota and snapshots CIDR metadata',()=>{
  const ips=['10.0.0.0/16','2001:db8::/32']; const v=validate(300,50000,50,true,ips); ips.push('0.0.0.0/0');
  assert.deepEqual(v,{requestsPerMinute:300,dailyQuota:'50000',burstLimit:50,enforceIpAllowlist:true,globalIpAllowlist:['10.0.0.0/16','2001:db8::/32']});
  assert.ok(Object.isFrozen(v.globalIpAllowlist)); assert.equal(validate(1,0,1,false,[]).dailyQuota,'0');
});
test('rejects malformed or unsafe limits without coercion',()=>{
  for(const v of [0,-1,1.5,2147483648,'300',NaN]) {assert.throws(()=>validate(v,0,1,true,[]),/LIMIT_INVALID/);assert.throws(()=>validate(1,0,v,true,[]),/LIMIT_INVALID/);}
  for(const v of [-1,1.5,Number.MAX_SAFE_INTEGER+1,'50000',NaN])assert.throws(()=>validate(1,v,1,true,[]),/QUOTA_INVALID/);
  assert.throws(()=>validate(1,1,1,'false',[]),/ENFORCEMENT_INVALID/);
});
test('rejects malformed CIDR, duplicates and accessor input',()=>{
  let called=false;const a=['10.0.0.0/16'];Object.defineProperty(a,'0',{get(){called=true;return '10.0.0.0/16';}});
  for(const ips of [['1.2.3.4'],['999.1.1.1/24'],['::/129'],['10.0.0.0/33'],['fe80::1%eth0/64'],['10.0.0.0/16','10.0.0.0/16'],new Array(1),a,new Array(129).fill('::/0')])assert.throws(()=>validate(1,1,1,true,ips),/IP_INVALID/);
  assert.equal(called,false);
});
test('migration and rollback require transaction',async()=>{
  const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/transaction/);await assert.rejects(new Migration().down(f.q as never),/transaction/);assert.deepEqual(f.calls,[]);
});
test('single platform policy, CIDR and safe quota; all writes blocked',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);assert.match(f.calls[0],/UNIQUE \(scope_key\)/);assert.match(f.calls[0],/daily_quota BETWEEN 0 AND 9007199254740991/);assert.match(f.calls[0],/global_ip_allowlist cidr\[\] NOT NULL/);
  assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE')));
});
test('entity and SQL named constraints agree',async()=>{
  const f=runner(true);await new Migration().up(f.q as never);const entity=readFileSync(new URL('../../policy-repositories/superadmin-api-rate-limits-policy-api-rate-limit-policy.entity.ts',import.meta.url),'utf8');
  const names=[...entity.matchAll(/@(?:Check|Unique)\('([^']+)'/g)].map(m=>m[1]).sort();const ddl=[...f.calls[0].matchAll(/CONSTRAINT "((?:CHK|UQ)_[^"]+)"/g)].map(m=>m[1]).sort();assert.equal(names.length,8);assert.deepEqual(names,ddl);
});
test('rollback locks before emptiness check and refuses nonempty evidence',async()=>{
  const f=runner(true,'Refusing to remove nonempty');await assert.rejects(new Migration().down(f.q as never),/mock failure/);assert.match(f.calls[0],/^LOCK TABLE/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));
});
