// RESPONSIBILITY: Identity-owned session, login and enrollment metadata; never expose credential or MFA secrets.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const invalid='IDENTITY.SECURITY_HISTORY.INVALID';
function own(row:unknown,key:string):unknown{const d=row&&typeof row==='object'?Object.getOwnPropertyDescriptor(row,key):undefined;invariant(d&&'value'in d,invalid);return d.value;}
function string(value:unknown,max:number,nullable=false):string|null{if(nullable&&value===null)return null;invariant(typeof value==='string'&&value.length<=max,invalid);return value;}
function date(value:unknown,nullable=false):string|null{if(nullable&&value===null)return null;invariant(value instanceof Date&&Number.isFinite(value.getTime()),invalid);return value.toISOString();}
function page<T>(items:T[],page:number,pageSize:number){return Object.freeze({page,pageSize,hasNext:items.length>pageSize,items:Object.freeze(items.slice(0,pageSize))});}
const sources={
 sessions:'SELECT id,device,status,started_at,last_seen_at,expires_at,revoked_at,revision FROM public.user_sessions WHERE user_id=$1::uuid AND deleted_at IS NULL ORDER BY last_seen_at DESC,id LIMIT $3 OFFSET $4',
 logins:'SELECT id,occurred_at,status FROM public.user_login_attempts WHERE user_id=$1::uuid ORDER BY occurred_at DESC,id LIMIT $3 OFFSET $4',
 enrollments:'SELECT id,method,status,enrolled_at,last_verified_at FROM public.user_mfa_enrollments WHERE user_id=$1::uuid AND deleted_at IS NULL ORDER BY id LIMIT $3 OFFSET $4'
} as const;
type Source=keyof typeof sources;
const order={sessions:"h.last_seen_at DESC,h.id",logins:"h.occurred_at DESC,h.id",enrollments:"h.id"} as const;
export class CoreIdentitySecurityHistoryRepository {
 constructor(private readonly db:string){invariant(databaseName(db),invalid);}
 private async read(tx:PermissionTransaction,id:string,kind:Source,p:number,size:number){
  invariant(uuid(id)&&Number.isSafeInteger(p)&&p>=1&&p<=10000&&Number.isSafeInteger(size)&&size>=1&&size<=100,invalid);
  const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'IDENTITY.SECURITY_HISTORY.TRANSACTION_REQUIRED');active();
  const db=await tx.query('SELECT current_database() AS name');active();invariant(Array.isArray(db)&&db.length===1&&own(db[0],'name')===this.db,'IDENTITY.SECURITY_HISTORY.DATABASE_MISMATCH');
  const target=id.toLowerCase();
  const rows=await tx.query(`SELECT u.id::text AS owner_id,h.* FROM public.users u LEFT JOIN LATERAL (${sources[kind]}) h ON TRUE WHERE u.id=$1::uuid AND u.deleted_at IS NULL AND current_database()=$2 ORDER BY ${order[kind]}`,[target,this.db,size+1,(p-1)*size]);active();
  invariant(Array.isArray(rows)&&rows.length<=size+1,invalid);if(rows.length===0)return null;
  const items:unknown[]=[];const seen=new Set<string>();
  for(const row of rows){invariant(own(row,'owner_id')===target,invalid);const id=own(row,'id');if(id===null){invariant(rows.length===1,invalid);continue;}invariant(uuid(id)&&!seen.has(id),invalid);seen.add(id);
   const status=string(own(row,'status'),128);invariant(status!==null&&status.length>0,invalid);
   if(kind==='sessions'){const revision=own(row,'revision');invariant(typeof revision==='number'&&Number.isInteger(revision)&&revision>=0&&revision<=2147483647,invalid);items.push(Object.freeze({id,status,device:string(own(row,'device'),512),startedAt:date(own(row,'started_at'),true),lastSeenAt:date(own(row,'last_seen_at')),expiresAt:date(own(row,'expires_at'),true),revokedAt:date(own(row,'revoked_at'),true),revision}));}
   else if(kind==='logins')items.push(Object.freeze({id,status,occurredAt:date(own(row,'occurred_at'))}));
   else items.push(Object.freeze({id,status,method:string(own(row,'method'),128),enrolledAt:date(own(row,'enrolled_at'),true),lastVerifiedAt:date(own(row,'last_verified_at'),true)}));
  }
  return page(items,p,size);
 }
 sessions(tx:PermissionTransaction,id:string,p:number,size:number){return this.read(tx,id,'sessions',p,size);}
 logins(tx:PermissionTransaction,id:string,p:number,size:number){return this.read(tx,id,'logins',p,size);}
 enrollments(tx:PermissionTransaction,id:string,p:number,size:number){return this.read(tx,id,'enrollments',p,size);}
}
