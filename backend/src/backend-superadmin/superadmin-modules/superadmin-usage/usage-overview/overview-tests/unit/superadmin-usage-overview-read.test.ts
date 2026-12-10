// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminUsageOverviewReadService,type UsageSnapshotPort} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-read.service.js';

const now=new Date('2026-12-05T00:00:00Z');
const scope={libraryId:'l',planId:'p',expected:{BRANCH:{unit:'branches',windowKey:'instant'},SMS:{unit:'messages',windowKey:'month'}}};
const metric={libraryId:'l',planId:'p',resource:'BRANCH' as const,unit:'branches',windowKey:'instant',current:'8',limit:'10',observedAt:now,sourceRevision:'1'};
const port:UsageSnapshotPort={authorize:async()=>scope,read:async(_s,r)=>r==='BRANCH'?[metric]:[]};
const service=(p:Partial<UsageSnapshotPort>={})=>new SuperadminUsageOverviewReadService({...port,...p},()=>now,1000);
test('authorized metric and missing data are distinct',async()=>{const r=await service().read('l');assert.equal(r.length,12);assert.equal(r.filter(x=>x.state==='AVAILABLE').length,1);assert.equal(r.find(x=>x.resource==='SMS')?.state,'UNAVAILABLE');});
test('wrong authorization scope prevents reads',async()=>{let calls=0;await assert.rejects(service({authorize:async()=>({...scope,libraryId:'other'}),read:async()=>{calls++;return [];}}).read('l'));assert.equal(calls,0);});
test('isolated source failure unavailable, remaining read still succeeds',async()=>{const r=await service({read:async(_s,key)=>{if(key==='SMS')throw Error('offline');return [metric];}}).read('l');assert.equal(r[0].state,'AVAILABLE');assert.equal(r.find(x=>x.resource==='SMS')?.state,'UNAVAILABLE');});
test('cross tenant or wrong resource source rejects',async()=>{for(const m of [{...metric,libraryId:'other'},{...metric,resource:'SMS' as const}])await assert.rejects(service({read:async()=>[m]}).read('l'),/USAGE_SOURCE_SCOPE_MISMATCH/);});
test('unconfigured resources not queried',async()=>{const keys:string[]=[];await service({read:async(_s,r)=>{keys.push(r);return [];}}).read('l');assert.deepEqual(keys,['BRANCH','SMS']);});
test('capture metric scalars and timestamp before a later source await',async()=>{
 const row={...metric,observedAt:new Date(now)};
 const result=await service({read:async(_s,key)=>{if(key==='BRANCH')return [row];row.current='100';row.libraryId='other';row.observedAt.setTime(0);return [];}}).read('l');
 assert.equal(result[0].state,'AVAILABLE');if(result[0].state==='AVAILABLE'){assert.equal(result[0].current,'8');assert.equal(result[0].observedAt.getTime(),now.getTime());}
});
test('capture plan and ignore inherited or malformed metric contracts',async()=>{
 let reads=0;const expected=Object.create({SMS:scope.expected.SMS});expected.BRANCH=scope.expected.BRANCH;expected.ADMIN={unit:123,windowKey:'instant'};
 const authorized={libraryId:'l',get planId(){return ++reads===1?'p':'other';},expected};const keys:string[]=[];
 await service({authorize:async()=>authorized,read:async(s,k)=>{assert.equal(s.planId,'p');keys.push(k);return [];}}).read('l');assert.equal(reads,1);assert.deepEqual(keys,['BRANCH']);
});
test('invalid metric date, revision or quantity type is unavailable',async()=>{
 for(const patch of [{observedAt:'invalid'},{sourceRevision:123},{current:8}]){
  const row={...metric,...patch} as unknown as typeof metric;const r=await service({read:async(_s,k)=>k==='BRANCH'?[row]:[]}).read('l');assert.equal(r[0].state,'UNAVAILABLE');
 }
});
test('ambiguous rows unavailable but wrong-scope or sparse rows reject',async()=>{
 const r=await service({read:async(_s,k)=>k==='BRANCH'?[metric,metric]:[]}).read('l');assert.equal(r[0].state,'UNAVAILABLE');
 await assert.rejects(service({read:async()=>[metric,{...metric,planId:'other'}]}).read('l'),/USAGE_SOURCE_SCOPE_MISMATCH/);
 await assert.rejects(service({read:async()=>Array(1)}).read('l'),/USAGE_SOURCE_SCOPE_MISMATCH/);
});
test('invalid identities and absent contracts fail before resource reads',async()=>{
 let calls=0;const read=async()=>{calls++;return [];};
 await assert.rejects(service({read}).read(' '),/USAGE_SCOPE_INVALID/);
 await assert.rejects(service({authorize:async()=>({...scope,planId:' '}),read}).read('l'),/USAGE_SCOPE_FORBIDDEN/);
 await assert.rejects(service({authorize:async()=>({...scope,expected:null as unknown as typeof scope.expected}),read}).read('l'),/USAGE_SCOPE_FORBIDDEN/);assert.equal(calls,0);
});
