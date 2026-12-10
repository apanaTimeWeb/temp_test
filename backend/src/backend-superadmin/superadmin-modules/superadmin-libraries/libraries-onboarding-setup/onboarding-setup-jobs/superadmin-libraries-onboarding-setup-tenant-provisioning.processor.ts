// RESPONSIBILITY: Own the onboarding provisioning recovery polling lifecycle; no public job payload or queue registration.
// FLOW: superadmin-libraries-onboarding-setup-provisioning-processor.factory.ts -> SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor

import {invariant} from '@/core/database/database-policy.js';

export interface RecoveryPass {readonly attempted:number;readonly ready:number;readonly failed:number;readonly wrapped:boolean}
export interface RecoveryWorker {runPass():Promise<Readonly<RecoveryPass>>}
export type ProcessorSignal='PASS_COMPLETE'|'PASS_FAILED';
export class SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor {
 private task:Promise<void>|null=null;
 private draining=false;
 private wake:(()=>void)|null=null;
 private readonly config:Readonly<{pollMs:number;errorMs:number}>;
 constructor(private readonly worker:RecoveryWorker,config:{pollMs:number;errorMs:number},private readonly report:(signal:ProcessorSignal)=>void){
  const {pollMs,errorMs}=config;
  invariant(Number.isSafeInteger(pollMs)&&pollMs>=100&&pollMs<=60000&&Number.isSafeInteger(errorMs)&&errorMs>=pollMs&&errorMs<=300000&&typeof worker.runPass==='function'&&typeof report==='function','TENANT.PROCESSOR.CONFIG_INVALID');
  this.config=Object.freeze({pollMs,errorMs});
 }
 private emit(signal:ProcessorSignal):void{try{this.report(signal);}catch{/* telemetry is not execution authority */}}
 private wait(ms:number):Promise<void>{if(this.draining)return Promise.resolve();return new Promise(resolve=>{const done=()=>{clearTimeout(timer);this.wake=null;resolve();};const timer=setTimeout(done,ms);this.wake=done;});}
 start():void{
  invariant(!this.draining,'TENANT.PROCESSOR.DRAINING');if(this.task!==null)return;
  this.task=Promise.resolve().then(()=>this.loop());
 }
 private async loop():Promise<void>{
  while(!this.draining){let delay=this.config.pollMs;
   try{const r=await this.worker.runPass();invariant(r&&Number.isSafeInteger(r.attempted)&&r.attempted>=0&&r.attempted<=100&&Number.isSafeInteger(r.ready)&&r.ready>=0&&Number.isSafeInteger(r.failed)&&r.failed>=0&&r.ready+r.failed===r.attempted&&typeof r.wrapped==='boolean','TENANT.PROCESSOR.RESULT_INVALID');if(r.failed>0)delay=this.config.errorMs;this.emit(r.failed>0?'PASS_FAILED':'PASS_COMPLETE');}
   catch{delay=this.config.errorMs;this.emit('PASS_FAILED');}
   await this.wait(delay);
  }
 }
 // Terminal drain: finish the in-flight pass before host closes master/tenant dependencies.
 async stop():Promise<void>{this.draining=true;this.wake?.();const pending=this.task;if(pending!==null){await pending;if(this.task===pending)this.task=null;}}
}
