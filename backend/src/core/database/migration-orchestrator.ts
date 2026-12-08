// RESPONSIBILITY: Resume tenant provisioning and verify migrations before activation; no live DDL here.
import {invariant,uuid,type DatabasePolicy} from '@/core/database/database-policy.js';
import type {TenantRegistry,TenantRecord} from '@/core/database/tenant-registry.js';
import {TenantPoolContentionError} from '@/core/database/tenant-pool-budget.js';
// Production adapters MUST provide distributed exclusivity, idempotent creation and separate migration manifests.
export interface MigrationPort {
  withExclusive<T>(key:string,work:()=>Promise<T>):Promise<T>;
  createOrVerifyTenant(r:Readonly<TenantRecord>):Promise<void>;
  migrateTenant(r:Readonly<TenantRecord>,targetVersion:string):Promise<void>;
  verifyTenant(r:Readonly<TenantRecord>,targetVersion:string):Promise<{schemaVersion:string;verifiedAt:string}>;
  migrateMaster(databaseIdentifier:string,targetVersion:string):Promise<void>;
  verifyMaster(databaseIdentifier:string,targetVersion:string):Promise<boolean>;
}
export class MigrationOrchestrator {
  constructor(private readonly registry:TenantRegistry,private readonly port:MigrationPort,private readonly policy:Readonly<DatabasePolicy>){}
  async runMaster():Promise<void>{await this.port.withExclusive('master-migrations',async()=>{await this.port.migrateMaster(this.policy.masterDatabase,this.policy.schemaVersion);invariant(await this.port.verifyMaster(this.policy.masterDatabase,this.policy.schemaVersion)===true,'DATABASE.MIGRATION.MASTER_UNVERIFIED');});}
  async resumeTenant(libraryId:string,attemptId:string):Promise<Readonly<TenantRecord>> {return this.resume(libraryId,attemptId,true);}
  // Recovery scans can be stale. Recheck failed-state exclusion inside the distributed lease.
  async resumePendingTenant(libraryId:string,attemptId:string):Promise<Readonly<TenantRecord>> {return this.resume(libraryId,attemptId,false);}
  private async resume(libraryId:string,attemptId:string,allowFailed:boolean):Promise<Readonly<TenantRecord>> {
    invariant(uuid(libraryId)&&uuid(attemptId),'TENANT.PROVISIONING.INVALID_ID');
    return this.port.withExclusive('tenant-provisioning:'+libraryId,async()=>{
      let r=await this.registry.get(libraryId);invariant(r.attemptId===attemptId,'TENANT.PROVISIONING.ATTEMPT_CONFLICT');
      if(r.status==='ACTIVE')return this.registry.active(libraryId);
      invariant(allowFailed||!['PROVISIONING_FAILED','MIGRATION_FAILED'].includes(r.status),'TENANT.PROVISIONING.EXPLICIT_RETRY_REQUIRED');
      if(r.status==='REQUESTED'||r.status==='PROVISIONING_FAILED')r=await this.registry.transition(r,'PROVISIONING');
      if(r.status==='MIGRATION_FAILED')r=await this.registry.transition(r,'MIGRATING');
      invariant(['PROVISIONING','MIGRATING','VERIFYING'].includes(r.status),'TENANT.PROVISIONING.STATE_DENIED');
      try {
        if(r.status==='PROVISIONING'){await this.port.createOrVerifyTenant(r);r=await this.registry.transition(r,'MIGRATING');}
        if(r.status==='MIGRATING'){await this.port.migrateTenant(r,this.policy.schemaVersion);r=await this.registry.transition(r,'VERIFYING');}
        const v=await this.port.verifyTenant(r,this.policy.schemaVersion);
        return await this.registry.transition(r,'ACTIVE',v);
      } catch(error) {
        // Typed local reservation contention occurs before pool initialization; leave the durable state recoverable.
        if(error instanceof TenantPoolContentionError)throw error;
        // CAS failures must not overwrite a newer state; any failure is propagated to the caller.
        const latest=await this.registry.get(libraryId);
        if(latest.revision===r.revision&&latest.attemptId===attemptId&&['PROVISIONING','MIGRATING','VERIFYING'].includes(latest.status))await this.registry.transition(latest,latest.status==='PROVISIONING'?'PROVISIONING_FAILED':'MIGRATION_FAILED');
        throw error;
      }
    });
  }
}
