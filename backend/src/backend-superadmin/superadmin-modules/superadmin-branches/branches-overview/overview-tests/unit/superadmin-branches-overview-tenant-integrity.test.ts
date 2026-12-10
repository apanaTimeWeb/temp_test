// RESPONSIBILITY: Superadmin module artifact for superadmin-branches-overview-tenant-integrity.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {verifyBranchTenantIntegrity} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/superadmin-branches-overview-tenant-integrity.js';

const id='11111111-1111-4111-8111-111111111111';
function fixture(failAt=-1,malformed:unknown=[{valid:false}]){const calls:{sql:string;params?:unknown[]}[]=[];return {calls,source:{async query(sql:string,params?:unknown[]){calls.push({sql,params});return calls.length===failAt?malformed:[{valid:true}];}}};}
test('verifies five independent tenant, history, index, trigger and data probes',async()=>{const f=fixture();await verifyBranchTenantIntegrity(f.source,id);assert.equal(f.calls.length,5);assert.deepEqual(f.calls[0].params,["(library_id = '"+id+"'::uuid)"]);assert.match(f.calls[2].sql,/indisunique/);assert.match(f.calls[3].sql,/tgtype=27/);assert.match(f.calls[3].sql,/tgtype=34/);assert.match(f.calls[3].params![0] as string,/Only closing an open manager assignment/);assert.deepEqual(f.calls[4].params,[id]);assert.match(f.calls[4].sql,/HAVING count\(\*\)>1/);});
test('each missing semantic probe fails closed without performing subsequent queries',async()=>{for(let i=1;i<=5;i++){const f=fixture(i);await assert.rejects(verifyBranchTenantIntegrity(f.source,id),/INTEGRITY_UNVERIFIED/);assert.equal(f.calls.length,i);}});
test('rejects malformed truthy evidence and bad tenant IDs without query',async()=>{for(const malformed of [[],[{valid:'true'}],[{valid:1}],[{valid:true},{valid:true}],[{get valid(){throw Error('getter');}}]]){const f=fixture(1,malformed);await assert.rejects(verifyBranchTenantIntegrity(f.source,id),/INTEGRITY_UNVERIFIED/);}const f=fixture();await assert.rejects(verifyBranchTenantIntegrity(f.source,'bad'),/INTEGRITY_UNVERIFIED/);assert.equal(f.calls.length,0);});
