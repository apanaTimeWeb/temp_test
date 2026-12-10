// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-metric.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {metricSeverity,projectUsage,type MetricSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-metric.domain.js';

const now=new Date('2026-12-05T00:00:00Z');
const row:MetricSnapshot={libraryId:'l',planId:'p',resource:'BRANCH',unit:'branches',current:'8',limit:'10',windowKey:'instant',observedAt:now,sourceRevision:'s1'};
const input={libraryId:'l',planId:'p',now,maxAgeMs:1000,expected:{BRANCH:{unit:'branches',windowKey:'instant'}},snapshots:[row]};
test('exact severity boundaries and zero limit frontend parity',()=>{for(const [n,w] of [[79n,'NORMAL'],[80n,'WARNING_80'],[89n,'WARNING_80'],[90n,'CRITICAL_90'],[99n,'CRITICAL_90'],[100n,'EXCEEDED_100'],[101n,'EXCEEDED_100']] as const)assert.equal(metricSeverity(n,100n),w);assert.equal(metricSeverity(0n,0n),'EXCEEDED_100');assert.equal(metricSeverity(9223372036854775806n,9223372036854775807n),'CRITICAL_90');});
test('all twelve keys emitted without invented zero values',()=>{const r=projectUsage(input);assert.equal(r.length,12);assert.equal(r.filter(x=>x.state==='AVAILABLE').length,1);assert.equal(r[0].state,'AVAILABLE');assert.equal(r[1].state,'UNAVAILABLE');assert.equal('current' in r[1],false);});
test('duplicate, stale, future, mismatched unit/window and unsafe quantity unavailable',()=>{for(const snapshots of [[row,row],[{...row,observedAt:new Date(now.getTime()-1001)}],[{...row,observedAt:new Date(now.getTime()+1)}],[{...row,unit:'bytes'}],[{...row,windowKey:'wrong'}],[{...row,current:'9223372036854775808'}]])assert.equal(projectUsage({...input,snapshots})[0].state,'UNAVAILABLE');});
test('cross tenant and plan mismatch rejected',()=>{for(const x of [{libraryId:'other'},{planId:'other'}])assert.throws(()=>projectUsage({...input,snapshots:[{...row,...x}]}));});
test('no expected unit/window contract means unavailable',()=>assert.equal(projectUsage({...input,expected:{}})[0].state,'UNAVAILABLE'));
