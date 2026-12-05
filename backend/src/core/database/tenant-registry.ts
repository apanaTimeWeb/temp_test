// RESPONSIBILITY: Enforce the master-owned tenant registry lifecycle without inventing host storage.
import {databaseName,invariant,uuid,type DatabasePolicy} from './database-policy.ts';
export type TenantStatus = 'REQUESTED'|'PROVISIONING'|'MIGRATING'|'VERIFYING'|'ACTIVE'|'PROVISIONING_FAILED'|'MIGRATION_FAILED'|'SUSPENDED'|'DELETION_PENDING';
export interface TenantRecord {
  libraryId: string; databaseIdentifier: string; schemaVersion: string|null;
  status: TenantStatus; attemptId: string; revision: number; verifiedAt: string|null;
}
// New internal port, not a claim about an existing host. CAS and audit append MUST be atomic.
export interface MasterRegistryStore {
  get(libraryId:string): Promise<TenantRecord|null>;
  // Must return the uniquely registered owner from MASTER_DB; ambiguous or absent returns null.
  ownerOfDatabase(databaseIdentifier:string):Promise<string|null>;
  compareAndAudit(previous:Readonly<TenantRecord>, next:Readonly<TenantRecord>):Promise<boolean>;
}
const transitions: Readonly<Record<TenantStatus,readonly TenantStatus[]>> = {
  REQUESTED:['PROVISIONING'], PROVISIONING:['MIGRATING','PROVISIONING_FAILED'],
  MIGRATING:['VERIFYING','MIGRATION_FAILED'], VERIFYING:['ACTIVE','MIGRATION_FAILED'],
  ACTIVE:['SUSPENDED','DELETION_PENDING'], PROVISIONING_FAILED:['PROVISIONING'],
  MIGRATION_FAILED:['MIGRATING'], SUSPENDED:['DELETION_PENDING'], DELETION_PENDING:[]
};
export class TenantRegistry {
  constructor(private readonly store:MasterRegistryStore,private readonly policy:Readonly<DatabasePolicy>) {}
  async get(libraryId:string):Promise<Readonly<TenantRecord>> {
    invariant(uuid(libraryId),'TENANT.IDENTITY.INVALID');
    const record=await this.store.get(libraryId);
    const r=record?Object.freeze({...record}):null;
    invariant(r && r.libraryId===libraryId && databaseName(r.databaseIdentifier) && r.databaseIdentifier!==this.policy.masterDatabase && uuid(r.attemptId) && Number.isSafeInteger(r.revision) && r.revision>=0 && Object.hasOwn(transitions,r.status),'TENANT.REGISTRY.INVALID');
    invariant(await this.store.ownerOfDatabase(r.databaseIdentifier)===libraryId,'TENANT.REGISTRY.DATABASE_COLLISION');
    return r;
  }
  async active(libraryId:string):Promise<Readonly<TenantRecord>> {
    const r=await this.get(libraryId);
    invariant(r.status==='ACTIVE' && r.schemaVersion===this.policy.schemaVersion && typeof r.verifiedAt==='string' && Number.isFinite(Date.parse(r.verifiedAt)),'TENANT.REGISTRY.NOT_READY');
    return r;
  }
  async transition(r:Readonly<TenantRecord>,status:TenantStatus,verification?:{schemaVersion:string;verifiedAt:string}):Promise<Readonly<TenantRecord>> {
    const current=await this.get(r.libraryId);
    invariant(current.revision===r.revision && current.attemptId===r.attemptId && current.status===r.status && current.databaseIdentifier===r.databaseIdentifier,'TENANT.REGISTRY.CONFLICT');
    invariant(transitions[current.status].includes(status),'TENANT.REGISTRY.TRANSITION_DENIED');
    invariant(current.revision<Number.MAX_SAFE_INTEGER,'TENANT.REGISTRY.CONFLICT');
    if(status==='ACTIVE') invariant(verification && verification.schemaVersion===this.policy.schemaVersion && Number.isFinite(Date.parse(verification.verifiedAt)),'TENANT.REGISTRY.SCHEMA_UNVERIFIED');
    else invariant(!verification,'TENANT.REGISTRY.INVALID_VERIFICATION');
    const next=Object.freeze({...current,status,revision:current.revision+1,schemaVersion:verification?.schemaVersion??current.schemaVersion,verifiedAt:verification?.verifiedAt??null});
    invariant(await this.store.compareAndAudit(current,next)===true,'TENANT.REGISTRY.CONFLICT');
    return next;
  }
}
