// Internal authorization-owned role catalog; no inferred permission matrix or grant mutation.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const error='AUTH.ROLE_READ.INVALID';
function own(row:unknown,key:string):unknown{const d=row&&typeof row==='object'?Object.getOwnPropertyDescriptor(row,key):undefined;invariant(d&&'value'in d,error);return d.value;}
export class CoreAuthorizationRoleReadRepository{
 constructor(private readonly master:string){invariant(databaseName(master),error);}
 async list(tx:PermissionTransaction,page:number,pageSize:number){
  invariant(Number.isSafeInteger(page)&&page>=1&&page<=10000&&Number.isSafeInteger(pageSize)&&pageSize>=1&&pageSize<=100,error);
  const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'AUTH.ROLE_READ.TRANSACTION_REQUIRED');active();const db=await tx.query('SELECT current_database() AS name');active();invariant(Array.isArray(db)&&db.length===1&&own(db[0],'name')===this.master,'AUTH.ROLE_READ.DATABASE_MISMATCH');
  const rows=await tx.query('SELECT id::text AS id,name,description,scope,revision FROM public.roles WHERE deleted_at IS NULL AND current_database()=$1 ORDER BY id LIMIT $2 OFFSET $3',[this.master,pageSize+1,(page-1)*pageSize]);active();invariant(Array.isArray(rows)&&rows.length<=pageSize+1,error);
  const items=rows.map(row=>{const id=own(row,'id'),name=own(row,'name'),description=own(row,'description'),scope=own(row,'scope'),revision=own(row,'revision');invariant(uuid(id)&&typeof name==='string'&&typeof description==='string'&&(scope===null||typeof scope==='string')&&typeof revision==='number'&&Number.isSafeInteger(revision)&&revision>=0,error);return Object.freeze({id,name,description,scope,revision});});invariant(new Set(items.map(r=>r.id)).size===items.length,error);return Object.freeze({page,pageSize,hasNext:items.length>pageSize,items:Object.freeze(items.slice(0,pageSize))});
 }
}
