import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor as Processor,type RecoveryPass} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-jobs/superadmin-libraries-onboarding-setup-tenant-provisioning.processor.js';

const config={pollMs:100,errorMs:100};
const good:RecoveryPass={attempted:1,ready:1,failed:0,wrapped:true};
function gate(){let release!:()=>void;const promise=new Promise<void>(r=>release=r);return {promise,release};}
test('start is idempotent and stop drains the active pass before returning',async()=>{const entered=gate(),work=gate();let calls=0,stopped=false;const p=new Processor({async runPass(){calls++;entered.release();await work.promise;return good;}},config,()=>{});p.start();p.start();await entered.promise;const stopping=p.stop().then(()=>stopped=true);await Promise.resolve();assert.equal(stopped,false);work.release();await stopping;assert.equal(calls,1);assert.equal(stopped,true);assert.throws(()=>p.start(),/DRAINING/);});
test('stop before initial microtask prevents work and repeated stop is safe',async()=>{let calls=0;const p=new Processor({async runPass(){calls++;return good;}},config,()=>{});p.start();await Promise.all([p.stop(),p.stop()]);assert.equal(calls,0);});
test('rejected, partial or malformed passes emit failure; telemetry exceptions do not prevent drain',async()=>{for(const runPass of [async()=>{throw Error('secret');},async()=>({attempted:1,ready:0,failed:1,wrapped:true}),async()=>({...good,ready:2})]){const reported=gate();const events:string[]=[];const p=new Processor({runPass},config,s=>{events.push(s);reported.release();throw Error('telemetry');});p.start();await reported.promise;await p.stop();assert.deepEqual(events,['PASS_FAILED']);}});
test('successful pass emits completion and drain interrupts poll delay',async()=>{const reported=gate();const events:string[]=[];const p=new Processor({async runPass(){return good;}},{pollMs:60000,errorMs:60000},s=>{events.push(s);reported.release();});p.start();await reported.promise;await p.stop();assert.deepEqual(events,['PASS_COMPLETE']);});
test('rejects invalid configuration without doing work',()=>{const worker={async runPass(){return good;}};for(const c of [{pollMs:99,errorMs:100},{pollMs:100,errorMs:99},{pollMs:100,errorMs:300001},{pollMs:NaN,errorMs:100}])assert.throws(()=>new Processor(worker,c,()=>{}),/CONFIG_INVALID/);});
