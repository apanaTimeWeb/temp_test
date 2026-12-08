// RESPONSIBILITY: Persist the shared MASTER_DB registry, CAS transitions and append-only audit atomically.
// FLOW: Validate state transition and database identity before any mutation; verify returned row before audit.
import { randomUUID } from 'node:crypto';
import type { DataSource, EntityManager } from 'typeorm';
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import type { MasterRegistryStore, TenantRecord } from '@/core/database/tenant-registry.js';
import { assertRegistryTransition,isRegistryRevision,isTenantStatus } from '@/core/database/tenant-registry-transition.policy.js';

import {prepareProvisioningRetry,RETRY_CONFLICT} from '@/core/database/tenant-provisioning-retry.policy.js';

type Row = Record<string, unknown>;
function rows(value: unknown): Row[] {
  invariant(Array.isArray(value) && value.every(r=>r && typeof r === 'object' && !Array.isArray(r)), 'DATABASE.REGISTRY.RESULT_INVALID');
  return value as Row[];
}
function readRecord(r: Row): TenantRecord {
  invariant(uuid(r.library_id) && databaseName(r.database_identifier) && uuid(r.provisioning_attempt_id), 'DATABASE.REGISTRY.ROW_INVALID');
  invariant(isRegistryRevision(r.revision), 'DATABASE.REGISTRY.REVISION_INVALID');
  invariant(isTenantStatus(r.status), 'DATABASE.REGISTRY.STATUS_INVALID');
  invariant(r.schema_version === null || typeof r.schema_version === 'string', 'DATABASE.REGISTRY.SCHEMA_INVALID');
  const timestamp = r.verified_at;
  const date = timestamp instanceof Date ? timestamp : typeof timestamp === 'string' ? new Date(timestamp) : null;
  invariant(timestamp === null || (date && Number.isFinite(date.valueOf())), 'DATABASE.REGISTRY.VERIFIED_AT_INVALID');
  return {libraryId:r.library_id,databaseIdentifier:r.database_identifier,schemaVersion:r.schema_version,status:r.status,attemptId:r.provisioning_attempt_id,revision:r.revision,verifiedAt:date?.toISOString()??null};
}
function sameRecord(a:Readonly<TenantRecord>,b:Readonly<TenantRecord>):boolean {
  return a.libraryId===b.libraryId&&a.databaseIdentifier===b.databaseIdentifier&&a.attemptId===b.attemptId&&a.revision===b.revision&&a.status===b.status&&a.schemaVersion===b.schemaVersion&&
    (a.verifiedAt===b.verifiedAt||(a.verifiedAt!==null&&b.verifiedAt!==null&&Date.parse(a.verifiedAt)===Date.parse(b.verifiedAt)));
}
const SELECT = 'library_id, database_identifier, schema_version, status, provisioning_attempt_id, revision, verified_at';
export class TypeOrmMasterRegistryStore implements MasterRegistryStore {
  private constructor(private readonly ds: DataSource,private readonly masterDatabase:string) {}
  public static async bind(ds: DataSource, masterDatabase:string):Promise<TypeOrmMasterRegistryStore> {
    invariant(ds.isInitialized && ds.options.type==='postgres' && databaseName(masterDatabase), 'DATABASE.MASTER.NOT_READY');
    const result=rows(await ds.query('SELECT current_database() AS database_name'));
    invariant(result.length===1&&result[0].database_name===masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
    return new TypeOrmMasterRegistryStore(ds,masterDatabase);
  }
  private async assertMaster(manager:EntityManager):Promise<void>{
    const result=rows(await manager.query('SELECT current_database() AS database_name'));
    invariant(result.length===1&&result[0].database_name===this.masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
  }
  // Trusted recovery scheduler only. Failed states need explicit retry authority.
  public async listProvisioningCandidates(after:string|null,limit:number):Promise<readonly Readonly<{libraryId:string;attemptId:string}>[]> {
    invariant((after===null||uuid(after)&&after===after.toLowerCase())&&Number.isInteger(limit)&&limit>=1&&limit<=100,'TENANT.RECOVERY.CONFIG_INVALID');
    const result=rows(await this.ds.query("SELECT r.library_id::text AS library_id,r.provisioning_attempt_id::text AS attempt_id FROM public.tenant_database_registries r JOIN public.libraries l ON l.id=r.library_id WHERE current_database()=$1 AND l.deleted_at IS NULL AND l.status='DRAFT' AND EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names z WHERE z.name=l.timezone) AND r.database_identifier='tenant_'||replace(r.library_id::text,'-','') AND r.status IN ('REQUESTED','PROVISIONING','MIGRATING','VERIFYING') AND ($2::uuid IS NULL OR r.library_id>$2::uuid) ORDER BY r.library_id LIMIT $3",[this.masterDatabase,after,limit]));
    invariant(result.length<=limit,'TENANT.RECOVERY.CANDIDATES_INVALID');let previous=after;
    return Object.freeze(result.map(r=>{invariant(uuid(r.library_id)&&r.library_id===r.library_id.toLowerCase()&&uuid(r.attempt_id)&&r.attempt_id===r.attempt_id.toLowerCase()&&(previous===null||r.library_id>previous),'TENANT.RECOVERY.CANDIDATES_INVALID');previous=r.library_id;return Object.freeze({libraryId:r.library_id,attemptId:r.attempt_id});}));
  }
  public async get(libraryId:string):Promise<TenantRecord|null> {
    invariant(uuid(libraryId),'TENANT.IDENTITY.INVALID');
    const result=rows(await this.ds.query('SELECT '+SELECT+' FROM public.tenant_database_registries WHERE library_id=$1 AND current_database()=$2 AND EXISTS(SELECT 1 FROM public.libraries l WHERE l.id=tenant_database_registries.library_id AND l.deleted_at IS NULL)',[libraryId,this.masterDatabase]));
    invariant(result.length<=1,'TENANT.REGISTRY.DATABASE_COLLISION');
    if(!result[0])return null;
    const record=readRecord(result[0]);
    invariant(record.libraryId===libraryId&&record.databaseIdentifier!==this.masterDatabase,'DATABASE.REGISTRY.ROW_INVALID');
    return record;
  }
  public async ownerOfDatabase(databaseIdentifier:string):Promise<string|null> {
    invariant(databaseName(databaseIdentifier)&&databaseIdentifier!==this.masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
    const result=rows(await this.ds.query('SELECT library_id, database_identifier FROM public.tenant_database_registries WHERE database_identifier=$1 AND current_database()=$2 AND EXISTS(SELECT 1 FROM public.libraries l WHERE l.id=tenant_database_registries.library_id AND l.deleted_at IS NULL)',[databaseIdentifier,this.masterDatabase]));
    invariant(result.length<=1,'TENANT.REGISTRY.DATABASE_COLLISION');
    if(!result[0])return null;
    invariant(uuid(result[0].library_id)&&result[0].database_identifier===databaseIdentifier,'DATABASE.REGISTRY.ROW_INVALID');
    return result[0].library_id;
  }
  private async recordTransition(manager:EntityManager,record:Readonly<TenantRecord>,operation:string,actorId:string|null):Promise<void> {
    await manager.query('INSERT INTO public.tenant_provisioning_attempts (id,library_id,attempt_id,stage,status,occurred_at) VALUES ($1,$2,$3,$4,$5,CURRENT_TIMESTAMP)',[randomUUID(),record.libraryId,record.attemptId,record.status,record.status]);
    await manager.query('INSERT INTO public.audit_logs (id,actor_id,library_id,operation,occurred_at,outcome,resource_type,resource_id,reason) VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP,$5,$6,$7,$8)',[randomUUID(),actorId,record.libraryId,operation,'SUCCESS','TENANT_REGISTRY',record.libraryId,record.status]);
  }
  private async insertRequested(manager:EntityManager,libraryId:string,databaseIdentifier:string,attemptId:string):Promise<TenantRecord>{
      const result=rows(await manager.query('WITH inserted AS (INSERT INTO public.tenant_database_registries (id,library_id,database_identifier,status,provisioning_attempt_id,revision) VALUES ($1,$2,$3,$4,$5,0) RETURNING '+SELECT+') SELECT * FROM inserted',[randomUUID(),libraryId,databaseIdentifier,'REQUESTED',attemptId]));
      invariant(result.length===1,'TENANT.REGISTRY.CREATE_FAILED');
      const record=readRecord(result[0]);
      invariant(sameRecord(record,{libraryId,databaseIdentifier,attemptId,status:'REQUESTED',revision:0,schemaVersion:null,verifiedAt:null}),'TENANT.REGISTRY.CREATE_FAILED');
      return record;
  }
  private async assertTransaction(manager:EntityManager,write:boolean):Promise<void>{
    invariant(manager.queryRunner?.isTransactionActive===true,'TENANT.REGISTRY.TRANSACTION_REQUIRED');
    const evidence=rows(await manager.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only"));
    invariant(manager.queryRunner?.isTransactionActive===true&&evidence.length===1&&evidence[0].name===this.masterDatabase&&evidence[0].isolation===(write?'read committed':'repeatable read')&&(!write||evidence[0].read_only==='off'),'DATABASE.SOURCE.IDENTITY_MISMATCH');
  }
  // Explicit internal intent only. Caller owns authorization, idempotency, audit and outbox in this transaction.
  // A request never establishes that a PostgreSQL database exists or is safe to adopt.
  public async requestDraftInTransaction(manager:EntityManager,libraryId:string,expected:number):Promise<Readonly<TenantRecord>>{
    invariant(uuid(libraryId)&&libraryId===libraryId.toLowerCase()&&isRegistryRevision(expected),'TENANT.REGISTRY.INVALID');
    const databaseIdentifier='tenant_'+libraryId.replace(/-/g,'');invariant(databaseName(databaseIdentifier)&&databaseIdentifier!==this.masterDatabase,'TENANT.REGISTRY.INVALID');
    await this.assertTransaction(manager,true);
    const libraries=rows(await manager.query("SELECT id::text AS id,revision FROM public.libraries WHERE id=$1::uuid AND status='DRAFT' AND deleted_at IS NULL FOR UPDATE",[libraryId]));
    invariant(manager.queryRunner?.isTransactionActive===true&&libraries.length===1&&libraries[0].id===libraryId&&libraries[0].revision===expected,'TENANT.REGISTRY.LIBRARY_CONFLICT');
    const existing=rows(await manager.query('SELECT id FROM public.tenant_database_registries WHERE library_id=$1::uuid OR database_identifier=$2',[libraryId,databaseIdentifier]));
    invariant(manager.queryRunner?.isTransactionActive===true&&existing.length===0,'TENANT.REGISTRY.BINDING_EXISTS');
    const record=await this.insertRequested(manager,libraryId,databaseIdentifier,randomUUID());
    invariant(manager.queryRunner?.isTransactionActive===true,'TENANT.REGISTRY.TRANSACTION_REQUIRED');
    const attemptRecordId=randomUUID();
    const written=rows(await manager.query("INSERT INTO public.tenant_provisioning_attempts (id,library_id,attempt_id,stage,status,occurred_at) VALUES ($1,$2,$3,'REQUESTED','REQUESTED',CURRENT_TIMESTAMP) RETURNING id::text AS id",[attemptRecordId,record.libraryId,record.attemptId]));
    invariant(manager.queryRunner?.isTransactionActive===true&&written.length===1&&written[0].id===attemptRecordId,'TENANT.REGISTRY.ATTEMPT_WRITE_FAILED');
    return Object.freeze(record);
  }
  // Explicit operator retry: durable state change only, no privileged work in the HTTP transaction.
  public async retryFailedInTransaction(manager:EntityManager,libraryId:string,expected:number):Promise<Readonly<{previous:Readonly<TenantRecord>;next:Readonly<TenantRecord>}>>{
    invariant(uuid(libraryId)&&libraryId===libraryId.toLowerCase()&&isRegistryRevision(expected)&&expected<2147483647,RETRY_CONFLICT);
    await this.assertTransaction(manager,true);
    const active=()=>invariant(manager.queryRunner?.isTransactionActive===true,'TENANT.REGISTRY.TRANSACTION_REQUIRED');
    const parents=rows(await manager.query("SELECT l.id::text AS id FROM public.libraries l WHERE l.id=$1::uuid AND l.deleted_at IS NULL AND l.status='DRAFT' AND current_database()=$2 AND EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names z WHERE z.name=l.timezone) FOR SHARE OF l",[libraryId,this.masterDatabase]));active();
    invariant(parents.length===1&&parents[0].id===libraryId,'TENANT.PROVISIONING.LIBRARY_NOT_READY');
    const locked=rows(await manager.query('SELECT '+SELECT+' FROM public.tenant_database_registries WHERE library_id=$1::uuid AND current_database()=$2 FOR UPDATE',[libraryId,this.masterDatabase]));active();
    invariant(locked.length===1,RETRY_CONFLICT);
    const previous=Object.freeze(readRecord(locked[0])),next=prepareProvisioningRetry(previous,libraryId,expected,this.masterDatabase);
    assertRegistryTransition(previous,next);
    const changed=rows(await manager.query('WITH changed AS (UPDATE public.tenant_database_registries SET status=$1,revision=$2,updated_at=CURRENT_TIMESTAMP WHERE library_id=$3::uuid AND database_identifier=$4 AND provisioning_attempt_id=$5::uuid AND status=$6 AND revision=$7 AND current_database()=$8 AND schema_version IS NULL AND verified_at IS NULL RETURNING '+SELECT+') SELECT * FROM changed',[next.status,next.revision,libraryId,previous.databaseIdentifier,previous.attemptId,previous.status,expected,this.masterDatabase]));active();
    invariant(changed.length===1&&sameRecord(readRecord(changed[0]),next),RETRY_CONFLICT);
    const id=randomUUID();
    const written=rows(await manager.query('INSERT INTO public.tenant_provisioning_attempts (id,library_id,attempt_id,stage,status,occurred_at) VALUES ($1,$2,$3,$4,$4,CURRENT_TIMESTAMP) RETURNING id::text AS id',[id,libraryId,next.attemptId,next.status]));active();
    invariant(written.length===1&&written[0].id===id,'TENANT.REGISTRY.ATTEMPT_WRITE_FAILED');
    return Object.freeze({previous,next});
  }
  // Status only: database identifier and attempt ID are never exposed at the operator projection boundary.
  public async inspectInTransaction(manager:EntityManager,libraryId:string):Promise<Readonly<{libraryId:string;status:TenantRecord['status'];revision:number}>|null>{
    invariant(uuid(libraryId),'TENANT.REGISTRY.INVALID');await this.assertTransaction(manager,false);
    const result=rows(await manager.query('SELECT r.library_id::text AS library_id,r.status,r.revision FROM public.tenant_database_registries r JOIN public.libraries l ON l.id=r.library_id AND l.deleted_at IS NULL WHERE r.library_id=$1::uuid',[libraryId]));
    invariant(manager.queryRunner?.isTransactionActive===true&&result.length<=1,'TENANT.REGISTRY.ROW_INVALID');if(!result.length)return null;const r=result[0];
    invariant(r.library_id===libraryId&&isTenantStatus(r.status)&&isRegistryRevision(r.revision),'TENANT.REGISTRY.ROW_INVALID');return Object.freeze({libraryId,status:r.status,revision:r.revision});
  }
  // Internal trusted owner call only: caller authorizes actor and resource before invoking.
  // No database is created and no ACTIVE state is assigned here.
  public async registerRequested(libraryId:string,databaseIdentifier:string,attemptId:string,actorId:string):Promise<TenantRecord> {
    invariant(uuid(libraryId)&&uuid(attemptId)&&uuid(actorId)&&databaseName(databaseIdentifier)&&databaseIdentifier!==this.masterDatabase,'TENANT.REGISTRY.INVALID');
    return this.ds.transaction(async manager=>{
      await this.assertMaster(manager);
      // FK alone allows soft-deleted identities. Check and lock both rows within the registration transaction.
      invariant(rows(await manager.query('SELECT id FROM public.libraries WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[libraryId])).length===1,'TENANT.REGISTRY.LIBRARY_NOT_AVAILABLE');
      invariant(rows(await manager.query('SELECT id FROM public.users WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[actorId])).length===1,'TENANT.REGISTRY.ACTOR_NOT_AVAILABLE');
      const record=await this.insertRequested(manager,libraryId,databaseIdentifier,attemptId);
      await this.recordTransition(manager,record,'TENANT.REGISTRY.REQUESTED',actorId);
      return record;
    });
  }
  public async compareAndAudit(previous:Readonly<TenantRecord>,next:Readonly<TenantRecord>):Promise<boolean> {
    const prior=Object.freeze({...previous}),target=Object.freeze({...next});
    assertRegistryTransition(prior,target);
    invariant(prior.databaseIdentifier!==this.masterDatabase,'TENANT.REGISTRY.INVALID');
    return this.ds.transaction(async manager=>{
      await this.assertMaster(manager);
      // New deterministic provisioning flow: serialize with organization configuration using the parent-first lock order.
      if(prior.databaseIdentifier==='tenant_'+prior.libraryId.replace(/-/g,'')&&['PROVISIONING','MIGRATING','VERIFYING','ACTIVE'].includes(target.status)){
        const ready=rows(await manager.query("SELECT l.id::text AS id FROM public.libraries l WHERE l.id=$1::uuid AND l.deleted_at IS NULL AND l.status='DRAFT' AND current_database()=$2 AND EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names z WHERE z.name=l.timezone) FOR SHARE OF l",[prior.libraryId,this.masterDatabase]));
        invariant(ready.length===1&&ready[0].id===prior.libraryId,'TENANT.PROVISIONING.LIBRARY_NOT_READY');
      }
      const result=rows(await manager.query('WITH changed AS (UPDATE public.tenant_database_registries SET status=$1,schema_version=$2,verified_at=$3,revision=$4,updated_at=CURRENT_TIMESTAMP WHERE current_database()=$12 AND EXISTS(SELECT 1 FROM public.libraries l WHERE l.id=tenant_database_registries.library_id AND l.deleted_at IS NULL) AND library_id=$5 AND database_identifier=$6 AND provisioning_attempt_id=$7 AND revision=$8 AND status=$9 AND schema_version IS NOT DISTINCT FROM $10 AND verified_at IS NOT DISTINCT FROM $11 RETURNING '+SELECT+') SELECT * FROM changed',[target.status,target.schemaVersion,target.verifiedAt,target.revision,prior.libraryId,prior.databaseIdentifier,prior.attemptId,prior.revision,prior.status,prior.schemaVersion,prior.verifiedAt,this.masterDatabase]));
      invariant(result.length<=1,'TENANT.REGISTRY.CONFLICT');
      if(!result[0])return false;
      const changed=readRecord(result[0]);
      invariant(sameRecord(changed,target),'TENANT.REGISTRY.CONFLICT');
      await this.recordTransition(manager,changed,'TENANT.REGISTRY.TRANSITION',null);
      return true;
    });
  }
}
