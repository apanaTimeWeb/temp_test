// RESPONSIBILITY: Conditional owner-local pending quota request read; no effective quota or write authority.
import type {PendingQuotaSnapshot} from '../quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.ts';
export interface PendingQuerySource {query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface PendingReadAuthority {authorize(libraryId:string,requestId:string):Promise<{actorId:string;libraryId:string;requestId:string}|null>}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const quantity=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
const sql=`SELECT id::text,library_id::text,resource_type,unit,current_limit::text,requested_limit::text,status,revision,submitted_by_id::text
 FROM public.superadmin_usage_quota_requests WHERE library_id=$1::uuid AND id=$2::uuid AND current_database()=$3
 AND deleted_at IS NULL AND status='PENDING' LIMIT 2`;
export class SuperadminUsageQuotaRequestsPendingReadRepository {
  private constructor(private readonly source:PendingQuerySource,private readonly database:string,private readonly authority:PendingReadAuthority){}
  static async bind(source:PendingQuerySource,database:string,authority:PendingReadAuthority):Promise<SuperadminUsageQuotaRequestsPendingReadRepository>{
    if(!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw Error('MASTER_DATABASE_INVALID');
    const rows=await source.query('SELECT current_database() AS name');
    if(!Array.isArray(rows)||rows.length!==1||rows[0]?.name!==database)throw Error('MASTER_DATABASE_MISMATCH');
    return new SuperadminUsageQuotaRequestsPendingReadRepository(source,database,authority);
  }
  async readPending(libraryId:string,requestId:string):Promise<PendingQuotaSnapshot|null>{
    if(!uuid(libraryId)||!uuid(requestId))throw Error('QUOTA_SCOPE_INVALID');
    const auth=await this.authority.authorize(libraryId,requestId);
    if(!auth||!uuid(auth.actorId)||auth.libraryId!==libraryId||auth.requestId!==requestId)throw Error('QUOTA_READ_FORBIDDEN');
    const rows=await this.source.query(sql,[libraryId,requestId,this.database]);
    if(!Array.isArray(rows)||rows.length>1)throw Error('QUOTA_REQUEST_AMBIGUOUS');
    if(rows.length===0)return null;
    const r=rows[0];
    if(!r||r.library_id!==libraryId||r.id!==requestId||r.status!=='PENDING'||!uuid(r.submitted_by_id)||!['BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP','API'].includes(r.resource_type)||
      typeof r.unit!=='string'||!r.unit.trim()||Array.from(r.unit.trim()).length>32||r.unit.includes('\u0000')||!quantity(r.current_limit)||!quantity(r.requested_limit)||BigInt(r.requested_limit)<=BigInt(r.current_limit)||
      !Number.isInteger(r.revision)||r.revision<0||r.revision>2147483647)throw Error('QUOTA_REQUEST_ROW_INVALID');
    return {id:r.id,libraryId,resourceType:r.resource_type,unit:r.unit,currentLimit:r.current_limit,requestedLimit:r.requested_limit,status:r.status,revision:r.revision,submittedById:r.submitted_by_id};
  }
}
