// RESPONSIBILITY: Owner-local read-only conditional metadata projection; no storage access or execution authority.
// FLOW: services -> SuperadminBackupOperationsTenantSnapshotReadRepository -> PostgreSQL (superadmin_backup_snapshots)

import { InternalServerErrorException } from '@nestjs/common';

export interface QuerySource { query(sql:string,parameters?:unknown[]):Promise<unknown>; }
/** Proposed internal authority port, not a verified or registered host RBAC contract. */
export interface ReadAuthority { authorize(libraryId:string,recordId:string):Promise<{actorId:string;libraryId:string;recordId:string}|null>; }
export interface CandidateMetadata { id:string;libraryId:string;scope:'TENANT_ISOLATED';verificationStatus:string;sizeBytes:string; }
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const quantity=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
const oneOf=(v:unknown,values:readonly string[]):v is string=>typeof v==='string'&&values.includes(v);
function field(row:unknown,key:string,error:string):unknown {
  if(!row||typeof row!=='object'||Array.isArray(row))throw new InternalServerErrorException(error);
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d))throw new InternalServerErrorException(error);
  return d.value;
}
const sql=`SELECT id::text AS id,library_id::text AS library_id,scope,verification_status,size_bytes::text AS size_bytes
 FROM public.superadmin_backup_snapshots WHERE id=$1::uuid AND library_id=$2::uuid
 AND current_database()=$3 AND deleted_at IS NULL AND scope='TENANT_ISOLATED' LIMIT 2`;
/**
 * Conditional read projection for a single explicitly authorized tenant record.
 * No platform-wide access, raw storage reference, provider credential, or write.
 * Missing, malformed and duplicate results remain distinct; no side effects.
 */
export class SuperadminBackupOperationsTenantSnapshotReadRepository {
  private constructor(private readonly source:QuerySource,private readonly database:string,private readonly authority:ReadAuthority){}
  /** Validate the supplied connection identity before constructing the unregistered adapter. */
  static async bind(source:QuerySource,database:string,authority:ReadAuthority):Promise<SuperadminBackupOperationsTenantSnapshotReadRepository>{
    if(typeof database!=='string'||!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw new InternalServerErrorException('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||field(rows[0],'name','MASTER_DATABASE_MISMATCH')!==database)throw new InternalServerErrorException('MASTER_DATABASE_MISMATCH');
    return new SuperadminBackupOperationsTenantSnapshotReadRepository(source,database,authority);
  }
  /** Authorize exact tenant and record before SQL; return only validated metadata. */
  async read(libraryId:string,recordId:string):Promise<CandidateMetadata|null>{
    if(!uuid(libraryId)||!uuid(recordId))throw new InternalServerErrorException('RESILIENCE_SCOPE_INVALID');
    const grant=await this.authority.authorize(libraryId,recordId);
    if(!uuid(field(grant,'actorId','RESILIENCE_READ_FORBIDDEN'))||field(grant,'libraryId','RESILIENCE_READ_FORBIDDEN')!==libraryId||field(grant,'recordId','RESILIENCE_READ_FORBIDDEN')!==recordId)throw new InternalServerErrorException('RESILIENCE_READ_FORBIDDEN');
    const rows=await this.source.query(sql,[recordId,libraryId,this.database]);
    if(!Array.isArray(rows)||rows.length>1)throw new InternalServerErrorException('RESILIENCE_ROW_AMBIGUOUS');
    if(!rows.length)return null;
    const r=rows[0],error='RESILIENCE_ROW_INVALID';
    const id=field(r,'id',error),rowLibrary=field(r,'library_id',error);
    const scope=field(r,'scope',error);
    const verificationStatus=field(r,'verification_status',error);
    const sizeBytes=field(r,'size_bytes',error);
    if(id!==recordId||rowLibrary!==libraryId||!(scope==='TENANT_ISOLATED'&&oneOf(verificationStatus,['VERIFIED','TESTING','FAILED','UNTESTED'])&&quantity(sizeBytes)))throw new InternalServerErrorException(error);
    return {id,libraryId,scope,verificationStatus,sizeBytes};
  }
}
