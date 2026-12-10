// RESPONSIBILITY: Bounded recovery pass for durable tenant provisioning, using the existing exclusive orchestrator.
// Internal trusted scheduler only; never a public endpoint or privileged database creator.
import {invariant,uuid} from '@/core/database/database-policy.js';
import type {TenantRecord} from '@/core/database/tenant-registry.js';
export interface ProvisioningCandidate {readonly libraryId:string;readonly attemptId:string}
export interface ProvisioningCandidateReader {listProvisioningCandidates(after:string|null,limit:number):Promise<readonly ProvisioningCandidate[]>}
export interface ProvisioningResumer {resumeTenant(libraryId:string,attemptId:string):Promise<Readonly<TenantRecord>>}
export type ProvisioningSignal='REGISTRY_READY'|'RECOVERY_FAILED';
export interface RecoveryPass {readonly attempted:number;readonly ready:number;readonly failed:number;readonly wrapped:boolean}
export class TenantProvisioningRecoveryWorker {
 private cursor:string|null=null;
 private running=false;
 constructor(private readonly reader:ProvisioningCandidateReader,private readonly resumer:ProvisioningResumer,private readonly batchSize:number,private readonly report:(signal:ProvisioningSignal)=>void){
  invariant(Number.isInteger(batchSize)&&batchSize>=1&&batchSize<=100,'TENANT.RECOVERY.CONFIG_INVALID');
 }
 private emit(signal:ProvisioningSignal):void{try{this.report(signal);}catch{/* telemetry does not decide provisioning state */}}
 async runPass():Promise<Readonly<RecoveryPass>>{
  invariant(!this.running,'TENANT.RECOVERY.BUSY');this.running=true;
  try{
   const rows=await this.reader.listProvisioningCandidates(this.cursor,this.batchSize);
   invariant(Array.isArray(rows)&&rows.length<=this.batchSize,'TENANT.RECOVERY.CANDIDATES_INVALID');
   let previous=this.cursor;
   const candidates:ProvisioningCandidate[]=[];
   for(const row of rows){
    invariant(row&&uuid(row.libraryId)&&row.libraryId===row.libraryId.toLowerCase()&&uuid(row.attemptId)&&row.attemptId===row.attemptId.toLowerCase()&&(previous===null||row.libraryId>previous),'TENANT.RECOVERY.CANDIDATES_INVALID');
    candidates.push(Object.freeze({libraryId:row.libraryId,attemptId:row.attemptId}));previous=row.libraryId;
   }
   let ready=0,failed=0;
   for(const c of candidates){
    this.cursor=c.libraryId;
    try{
     const r=await this.resumer.resumeTenant(c.libraryId,c.attemptId);
     invariant(r.libraryId===c.libraryId&&r.attemptId===c.attemptId&&r.status==='ACTIVE'&&typeof r.schemaVersion==='string'&&r.schemaVersion.length>0&&typeof r.verifiedAt==='string'&&Number.isFinite(Date.parse(r.verifiedAt)),'TENANT.RECOVERY.RESULT_INVALID');
     ready++;this.emit('REGISTRY_READY');
    }catch{failed++;this.emit('RECOVERY_FAILED');}
   }
   const wrapped=candidates.length<this.batchSize;if(wrapped)this.cursor=null;
   return Object.freeze({attempted:candidates.length,ready,failed,wrapped});
  }finally{this.running=false;}
 }
}
