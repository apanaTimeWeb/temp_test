// RESPONSIBILITY: Persist the shared MASTER_DB registry, CAS transitions and append-only audit atomically.
import { randomUUID } from 'node:crypto';
import type { DataSource, EntityManager } from 'typeorm';
import { databaseName, invariant, uuid } from '../../database/database-policy.js';
import type { MasterRegistryStore, TenantRecord, TenantStatus } from '../../database/tenant-registry.js';

type Row = Record<string, unknown>;
function rows(value: unknown): Row[] {
  invariant(Array.isArray(value) && value.every(r=>r && typeof r === 'object' && !Array.isArray(r)), 'DATABASE.REGISTRY.RESULT_INVALID');
  return value as Row[];
}
const statuses: readonly TenantStatus[] = ['REQUESTED','PROVISIONING','MIGRATING','VERIFYING','ACTIVE','PROVISIONING_FAILED','MIGRATION_FAILED','SUSPENDED','DELETION_PENDING'];
function readRecord(r: Row): TenantRecord {
  invariant(uuid(r.library_id) && databaseName(r.database_identifier) && uuid(r.provisioning_attempt_id), 'DATABASE.REGISTRY.ROW_INVALID');
  invariant(typeof r.revision === 'number' && Number.isSafeInteger(r.revision) && r.revision >= 0, 'DATABASE.REGISTRY.REVISION_INVALID');
  invariant(typeof r.status === 'string' && statuses.includes(r.status as TenantStatus), 'DATABASE.REGISTRY.STATUS_INVALID');
  invariant(r.schema_version === null || typeof r.schema_version === 'string', 'DATABASE.REGISTRY.SCHEMA_INVALID');
  const timestamp = r.verified_at;
  const date = timestamp instanceof Date ? timestamp : typeof timestamp === 'string' ? new Date(timestamp) : null;
  invariant(timestamp === null || (date && Number.isFinite(date.valueOf())), 'DATABASE.REGISTRY.VERIFIED_AT_INVALID');
  return {libraryId:r.library_id,databaseIdentifier:r.database_identifier,schemaVersion:r.schema_version,status:r.status as TenantStatus,attemptId:r.provisioning_attempt_id,revision:r.revision,verifiedAt:date?.toISOString()??null};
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
  public async get(libraryId:string):Promise<TenantRecord|null> {
    invariant(uuid(libraryId),'TENANT.IDENTITY.INVALID');
    const result=rows(await this.ds.query('SELECT '+SELECT+' FROM public.tenant_database_registries WHERE library_id=$1',[libraryId]));
    invariant(result.length<=1,'TENANT.REGISTRY.DATABASE_COLLISION');
    return result[0]?readRecord(result[0]):null;
  }
  public async ownerOfDatabase(databaseIdentifier:string):Promise<string|null> {
    invariant(databaseName(databaseIdentifier)&&databaseIdentifier!==this.masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
    const result=rows(await this.ds.query('SELECT library_id FROM public.tenant_database_registries WHERE database_identifier=$1',[databaseIdentifier]));
    invariant(result.length<=1,'TENANT.REGISTRY.DATABASE_COLLISION');
    if(!result[0])return null;
    invariant(uuid(result[0].library_id),'DATABASE.REGISTRY.ROW_INVALID');
    return result[0].library_id;
  }
  private async recordTransition(manager:EntityManager,record:Readonly<TenantRecord>,operation:string,actorId:string|null):Promise<void> {
    await manager.query('INSERT INTO public.tenant_provisioning_attempts (id,library_id,attempt_id,stage,status,occurred_at) VALUES ($1,$2,$3,$4,$5,CURRENT_TIMESTAMP)',[randomUUID(),record.libraryId,record.attemptId,record.status,record.status]);
    await manager.query('INSERT INTO public.audit_logs (id,actor_id,library_id,operation,occurred_at,outcome,resource_type,resource_id,reason) VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP,$5,$6,$7,$8)',[randomUUID(),actorId,record.libraryId,operation,'SUCCESS','TENANT_REGISTRY',record.libraryId,record.status]);
  }
  // Internal trusted owner call only: caller authorizes actor and resource before invoking.
  // No database is created and no ACTIVE state is assigned here.
  public async registerRequested(libraryId:string,databaseIdentifier:string,attemptId:string,actorId:string):Promise<TenantRecord> {
    invariant(uuid(libraryId)&&uuid(attemptId)&&uuid(actorId)&&databaseName(databaseIdentifier)&&databaseIdentifier!==this.masterDatabase,'TENANT.REGISTRY.INVALID');
    return this.ds.transaction(async manager=>{
      // FK alone allows soft-deleted identities. Check and lock both rows within the registration transaction.
      invariant(rows(await manager.query('SELECT id FROM public.libraries WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[libraryId])).length===1,'TENANT.REGISTRY.LIBRARY_NOT_AVAILABLE');
      invariant(rows(await manager.query('SELECT id FROM public.users WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[actorId])).length===1,'TENANT.REGISTRY.ACTOR_NOT_AVAILABLE');
      const result=rows(await manager.query('WITH inserted AS (INSERT INTO public.tenant_database_registries (id,library_id,database_identifier,status,provisioning_attempt_id,revision) VALUES ($1,$2,$3,$4,$5,0) RETURNING '+SELECT+') SELECT * FROM inserted',[randomUUID(),libraryId,databaseIdentifier,'REQUESTED',attemptId]));
      invariant(result.length===1,'TENANT.REGISTRY.CREATE_FAILED');
      const record=readRecord(result[0]);
      await this.recordTransition(manager,record,'TENANT.REGISTRY.REQUESTED',actorId);
      return record;
    });
  }
  public async compareAndAudit(previous:Readonly<TenantRecord>,next:Readonly<TenantRecord>):Promise<boolean> {
    invariant(uuid(previous.libraryId)&&uuid(previous.attemptId)&&databaseName(previous.databaseIdentifier)&&previous.databaseIdentifier!==this.masterDatabase,'TENANT.REGISTRY.INVALID');
    invariant(next.libraryId===previous.libraryId&&next.databaseIdentifier===previous.databaseIdentifier&&next.attemptId===previous.attemptId&&next.revision===previous.revision+1&&Number.isSafeInteger(next.revision),'TENANT.REGISTRY.CONFLICT');
    invariant(statuses.includes(previous.status)&&statuses.includes(next.status),'TENANT.REGISTRY.INVALID');
    return this.ds.transaction(async manager=>{
      const result=rows(await manager.query('WITH changed AS (UPDATE public.tenant_database_registries SET status=$1,schema_version=$2,verified_at=$3,revision=$4,updated_at=CURRENT_TIMESTAMP WHERE library_id=$5 AND database_identifier=$6 AND provisioning_attempt_id=$7 AND revision=$8 AND status=$9 AND schema_version IS NOT DISTINCT FROM $10 AND verified_at IS NOT DISTINCT FROM $11 RETURNING '+SELECT+') SELECT * FROM changed',[next.status,next.schemaVersion,next.verifiedAt,next.revision,previous.libraryId,previous.databaseIdentifier,previous.attemptId,previous.revision,previous.status,previous.schemaVersion,previous.verifiedAt]));
      invariant(result.length<=1,'TENANT.REGISTRY.CONFLICT');
      if(!result[0])return false;
      await this.recordTransition(manager,readRecord(result[0]),'TENANT.REGISTRY.TRANSITION',null);
      return true;
    });
  }
}
