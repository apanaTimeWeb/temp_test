// RESPONSIBILITY: Redacted platform library directory; no tenant connection or contact/credential projection.
// FLOW: superadmin-libraries-overview-response.mapper.ts | superadmin-libraries-overview-runtime.factory.ts -> SuperadminLibrariesOverviewReadRepository -> PostgreSQL (libraries)

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

import {normalizeLibraryDirectoryFilter} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-domain/superadmin-libraries-overview-directory-filter.domain.js';

import type {LibraryTx} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

export interface LibrarySummary {readonly id:string;readonly code:string;readonly name:string;readonly city:string;readonly status:string;readonly revision:number}
export interface LibraryPage {readonly page:number;readonly limit:number;readonly total:number;readonly items:readonly LibrarySummary[]}
const fields='id::text AS id,code,name,city,status,revision';
function map(r:Record<string,unknown>):Readonly<LibrarySummary>{invariant(r&&uuid(r.id)&&typeof r.code==='string'&&r.code.length>0&&typeof r.name==='string'&&r.name.length>0&&typeof r.city==='string'&&r.city.length>0&&typeof r.status==='string'&&['DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED'].includes(r.status)&&typeof r.revision==='number'&&Number.isInteger(r.revision)&&r.revision>=0&&r.revision<=2147483647,'LIBRARY.READ.EVIDENCE_INVALID');return Object.freeze({id:r.id,code:r.code,name:r.name,city:r.city,status:r.status,revision:r.revision});}
function active(tx:LibraryTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'LIBRARY.TRANSACTION.REQUIRED');}
/**
 * superadmin-libraries-overview-read.repository implementation.
 */
export class SuperadminLibrariesOverviewReadRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'LIBRARY.DATABASE.INVALID');}
 private async verify(tx:LibraryTx):Promise<void>{active(tx);const r=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation");active(tx);invariant(Array.isArray(r)&&r.length===1&&r[0]?.name===this.db&&r[0]?.isolation==='repeatable read','LIBRARY.DATABASE.MISMATCH');}
 async list(tx:LibraryTx,page:number,limit:number):Promise<Readonly<LibraryPage>>{invariant(Number.isInteger(page)&&page>=1&&page<=10000&&Number.isInteger(limit)&&limit>=1&&limit<=100,'LIBRARY.READ.PAGINATION_INVALID');await this.verify(tx);const c=await tx.query('SELECT count(*)::text AS total FROM public.libraries WHERE deleted_at IS NULL AND current_database()=$1',[this.db]);active(tx);invariant(Array.isArray(c)&&c.length===1&&typeof c[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(c[0].total),'LIBRARY.READ.EVIDENCE_INVALID');const total=Number(c[0].total),offset=(page-1)*limit;invariant(Number.isSafeInteger(total),'LIBRARY.READ.EVIDENCE_INVALID');const rows=await tx.query('SELECT '+fields+' FROM public.libraries WHERE deleted_at IS NULL AND current_database()=$1 ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3',[this.db,limit,offset]);active(tx);invariant(Array.isArray(rows)&&rows.length===Math.min(limit,Math.max(0,total-offset)),'LIBRARY.READ.EVIDENCE_INVALID');const items=rows.map(map);invariant(new Set(items.map(x=>x.id)).size===items.length,'LIBRARY.READ.EVIDENCE_INVALID');return Object.freeze({page,limit,total,items:Object.freeze(items)});}
 async listFiltered(tx:LibraryTx,page:number,limit:number,input:unknown):Promise<Readonly<LibraryPage>>{
  const f=normalizeLibraryDirectoryFilter(input);
  invariant(Number.isInteger(page)&&page>=1&&page<=10000&&Number.isInteger(limit)&&limit>=1&&limit<=100,'LIBRARY.READ.PAGINATION_INVALID');
  await this.verify(tx);
  const where=" FROM public.libraries WHERE deleted_at IS NULL AND current_database()=$1 AND ($2::text IS NULL OR status=$2) AND ($3::text='' OR strpos(lower(name),lower($3))>0 OR strpos(lower(city),lower($3))>0 OR strpos(lower(code),lower($3))>0)";
  const args=[this.db,f.status,f.search],offset=(page-1)*limit;
  const c=await tx.query('SELECT count(*)::text AS total'+where,args);active(tx);
  invariant(Array.isArray(c)&&c.length===1&&typeof c[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(c[0].total),'LIBRARY.READ.EVIDENCE_INVALID');
  const total=Number(c[0].total);invariant(Number.isSafeInteger(total),'LIBRARY.READ.EVIDENCE_INVALID');
  const rows=await tx.query('SELECT '+fields+where+' ORDER BY created_at DESC,id DESC LIMIT $4 OFFSET $5',[...args,limit,offset]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===Math.min(limit,Math.max(0,total-offset)),'LIBRARY.READ.EVIDENCE_INVALID');
  const items=rows.map(map);invariant(new Set(items.map(x=>x.id)).size===items.length&&items.every(x=>f.status===null||x.status===f.status),'LIBRARY.READ.EVIDENCE_INVALID');
  return Object.freeze({page,limit,total,items:Object.freeze(items)});
 }
 async detail(tx:LibraryTx,id:string):Promise<Readonly<LibrarySummary>|null>{invariant(uuid(id),'LIBRARY.READ.ID_INVALID');const key=id.toLowerCase();await this.verify(tx);const r=await tx.query('SELECT '+fields+' FROM public.libraries WHERE deleted_at IS NULL AND current_database()=$1 AND id=$2::uuid',[this.db,key]);active(tx);invariant(Array.isArray(r)&&r.length<=1,'LIBRARY.READ.EVIDENCE_INVALID');if(!r.length)return null;const x=map(r[0]);invariant(x.id===key,'LIBRARY.READ.EVIDENCE_INVALID');return x;}
}
