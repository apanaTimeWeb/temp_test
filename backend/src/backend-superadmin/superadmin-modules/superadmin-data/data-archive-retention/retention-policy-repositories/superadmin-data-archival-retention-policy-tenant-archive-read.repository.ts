// RESPONSIBILITY: Owner-local read-only conditional metadata projection; no storage access or execution authority.
// FLOW: services -> SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository -> PostgreSQL (superadmin_archive_records)

import { InternalServerErrorException } from '@nestjs/common';

export interface QuerySource { query(sql:string,parameters?:unknown[]):Promise<unknown>; }
/** Proposed internal authority port, not a verified or registered host RBAC contract. */
export interface ReadAuthority { authorize(libraryId:string,recordId:string):Promise<{actorId:string;libraryId:string;recordId:string}|null>; }
export interface CandidateMetadata { id:string;libraryId:string;entityType:string;storageTier:string;sizeBytes:string; }
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const quantity=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
const oneOf=(v:unknown,values:readonly string[]):v is string=>typeof v==='string'&&values.includes(v);
function field(row:unknown,key:string,error:string):unknown {
  if(!row||typeof row!=='object'||Array.isArray(row))throw new InternalServerErrorException(error);
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d))throw new InternalServerErrorException(error);
  return d.value;
}
const sql=`SELECT id::text AS id,library_id::text AS library_id,entity_type,storage_tier,size_bytes::text AS size_bytes
 FROM public.superadmin_archive_records WHERE id=$1::uuid AND library_id=$2::uuid
 AND current_database()=$3 AND deleted_at IS NULL LIMIT 2`;
/**
 * Conditional read projection for a single explicitly authorized tenant record.
 * No platform-wide access, raw storage reference, provider credential, or write.
 * Missing, malformed and duplicate results remain distinct; no side effects.
 */
export class SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository {
  private constructor(private readonly source:QuerySource,private readonly database:string,private readonly authority:ReadAuthority){}
  /** Validate the supplied connection identity before constructing the unregistered adapter. */
  static async bind(source:QuerySource,database:string,authority:ReadAuthority):Promise<SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository>{
    if(typeof database!=='string'||!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw new InternalServerErrorException('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||field(rows[0],'name','MASTER_DATABASE_MISMATCH')!==database)throw new InternalServerErrorException('MASTER_DATABASE_MISMATCH');
    return new SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository(source,database,authority);
  }
  /** Authorize exact tenant and record before SQL; return only validated metadata. */
  async read(libraryId:string,recordId:string):Promise<CandidateMetadata|null>{
    if(!uuid(libraryId)||!uuid(recordId))throw new InternalServerErrorException('RESILIENCE_SCOPE_INVALID');
    const scope=await this.authority.authorize(libraryId,recordId);
    if(!uuid(field(scope,'actorId','RESILIENCE_READ_FORBIDDEN'))||field(scope,'libraryId','RESILIENCE_READ_FORBIDDEN')!==libraryId||field(scope,'recordId','RESILIENCE_READ_FORBIDDEN')!==recordId)throw new InternalServerErrorException('RESILIENCE_READ_FORBIDDEN');
    const rows=await this.source.query(sql,[recordId,libraryId,this.database]);
    if(!Array.isArray(rows)||rows.length>1)throw new InternalServerErrorException('RESILIENCE_ROW_AMBIGUOUS');
    if(!rows.length)return null;
    const r=rows[0],error='RESILIENCE_ROW_INVALID';
    const id=field(r,'id',error),rowLibrary=field(r,'library_id',error);
    const entityType=field(r,'entity_type',error);
    const storageTier=field(r,'storage_tier',error);
    const sizeBytes=field(r,'size_bytes',error);
    if(id!==recordId||rowLibrary!==libraryId||!(oneOf(entityType,['CLOSED_PATRONS','EXPIRED_CIRCULATION_LOGS','INACTIVE_FINANCIAL_INVOICES','SECURITY_AUDIT_TRAILS','ARCHIVED_SEAT_LOGS'])&&oneOf(storageTier,['HOT_POSTGRES','WARM_S3_STANDARD','COLD_GLACIER_VAULT'])&&quantity(sizeBytes)))throw new InternalServerErrorException(error);
    return {id,libraryId,entityType,storageTier,sizeBytes};
  }
}
