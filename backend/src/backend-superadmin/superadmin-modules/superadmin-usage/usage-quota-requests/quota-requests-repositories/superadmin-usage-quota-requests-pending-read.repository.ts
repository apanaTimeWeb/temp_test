// RESPONSIBILITY: Conditional owner-local pending quota request read; no effective quota or write authority.
// FLOW: services -> SuperadminUsageQuotaRequestsPendingReadRepository -> PostgreSQL (superadmin_usage_quota_requests)

import { InternalServerErrorException } from '@nestjs/common';

import type {PendingQuotaSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.js';

export interface PendingQuerySource {query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface PendingReadAuthority {authorize(libraryId:string,requestId:string):Promise<{actorId:string;libraryId:string;requestId:string}|null>}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const quantity=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
function ownField(row:unknown,key:string):unknown {
  if(!row||typeof row!=='object'||Array.isArray(row))throw new InternalServerErrorException('QUOTA_REQUEST_ROW_INVALID');
  const field=Object.getOwnPropertyDescriptor(row,key);
  if(!field||!('value' in field))throw new InternalServerErrorException('QUOTA_REQUEST_ROW_INVALID');
  return field.value;
}
const sql=`SELECT id::text,library_id::text,resource_type,unit,current_limit::text,requested_limit::text,status,revision,submitted_by_id::text
 FROM public.superadmin_usage_quota_requests WHERE library_id=$1::uuid AND id=$2::uuid AND current_database()=$3
 AND deleted_at IS NULL AND status='PENDING' LIMIT 2`;
/**
 * superadmin-usage-quota-requests-pending-read.repository implementation.
 */
export class SuperadminUsageQuotaRequestsPendingReadRepository {
  private constructor(private readonly source:PendingQuerySource,private readonly database:string,private readonly authority:PendingReadAuthority){}
  static async bind(source:PendingQuerySource,database:string,authority:PendingReadAuthority):Promise<SuperadminUsageQuotaRequestsPendingReadRepository>{
    if(typeof database!=='string'||!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw new InternalServerErrorException('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||ownField(rows[0],'name')!==database)throw new InternalServerErrorException('MASTER_DATABASE_MISMATCH');
    return new SuperadminUsageQuotaRequestsPendingReadRepository(source,database,authority);
  }
  /**
   * @description Executes readPending operation.
   * @returns Promise resolving to the operation result.
   */
  async readPending(libraryId:string,requestId:string):Promise<PendingQuotaSnapshot|null>{
    if(!uuid(libraryId)||!uuid(requestId))throw new InternalServerErrorException('QUOTA_SCOPE_INVALID');
    const auth=await this.authority.authorize(libraryId,requestId);
    if(!auth||typeof auth!=='object')throw new InternalServerErrorException('QUOTA_READ_FORBIDDEN');
    const actor=Object.getOwnPropertyDescriptor(auth,'actorId'),library=Object.getOwnPropertyDescriptor(auth,'libraryId'),request=Object.getOwnPropertyDescriptor(auth,'requestId');
    if(!actor||!('value' in actor)||!uuid(actor.value)||!library||!('value' in library)||library.value!==libraryId||!request||!('value' in request)||request.value!==requestId)throw new InternalServerErrorException('QUOTA_READ_FORBIDDEN');
    const rows=await this.source.query(sql,[libraryId,requestId,this.database]);
    if(!Array.isArray(rows)||rows.length>1)throw new InternalServerErrorException('QUOTA_REQUEST_AMBIGUOUS');
    if(rows.length===0)return null;
    const r=rows[0];
    const id=ownField(r,'id'),rowLibrary=ownField(r,'library_id'),status=ownField(r,'status'),submittedById=ownField(r,'submitted_by_id');
    const resourceType=ownField(r,'resource_type'),unit=ownField(r,'unit'),currentLimit=ownField(r,'current_limit'),requestedLimit=ownField(r,'requested_limit'),revision=ownField(r,'revision');
    if(rowLibrary!==libraryId||id!==requestId||status!=='PENDING'||!uuid(submittedById)||typeof resourceType!=='string'||!['BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP','API'].includes(resourceType)||
      typeof unit!=='string'||!unit.trim()||Array.from(unit.trim()).length>32||unit.includes('\u0000')||!quantity(currentLimit)||!quantity(requestedLimit)||BigInt(requestedLimit)<=BigInt(currentLimit)||
      typeof revision!=='number'||!Number.isInteger(revision)||revision<0||revision>2147483647)throw new InternalServerErrorException('QUOTA_REQUEST_ROW_INVALID');
    return {id,libraryId,resourceType,unit,currentLimit,requestedLimit,status,revision,submittedById};
  }
}
