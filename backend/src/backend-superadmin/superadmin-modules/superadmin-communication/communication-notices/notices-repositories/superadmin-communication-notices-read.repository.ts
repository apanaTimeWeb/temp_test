// RESPONSIBILITY: Owner-local internal metadata read; no public audience filtering, expiry interpretation or dispatch.
// FLOW: Service -> Repository -> Database
import {databaseName,invariant} from '@/core/database/database-policy.js';
import {mapNotice,noticeId,pageInput,type NoticeSnapshot,type NoticePage} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-snapshot.domain.js';
import {active,noticeColumns,verifyNoticeTransaction,type NoticeTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';
/**
 * superadmin-communication-notices-read.repository implementation.
 */
export class SuperadminCommunicationNoticesReadRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'NOTICES.DATABASE.INVALID');}
 async findPage(tx:NoticeTransaction,page:unknown,limit:unknown):Promise<Readonly<NoticePage>>{
  const p=pageInput(page,limit);await verifyNoticeTransaction(tx,this.masterDatabase,false);
  const counts=await tx.query('SELECT count(*)::text AS total FROM public.superadmin_communication_notices WHERE deleted_at IS NULL');active(tx);
  invariant(Array.isArray(counts)&&counts.length===1&&typeof counts[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(counts[0].total),'NOTICES.COUNT.INVALID');
  const total=Number(counts[0].total);invariant(Number.isSafeInteger(total),'NOTICES.COUNT.INVALID');
  const rows=await tx.query(`SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE deleted_at IS NULL ORDER BY created_at DESC,id DESC LIMIT $1 OFFSET $2`,[p.limit,p.offset]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===Math.max(0,Math.min(p.limit,total-p.offset)),'NOTICES.PAGE.INCONSISTENT');
  const items=rows.map(mapNotice);invariant(items.every(x=>x.deletedAt===null)&&new Set(items.map(x=>x.id)).size===items.length,'NOTICES.PAGE.INCONSISTENT');
  return Object.freeze({items:Object.freeze(items),page:p.page,limit:p.limit,total});
 }
 async findById(tx:NoticeTransaction,id:unknown):Promise<Readonly<NoticeSnapshot>|null>{
  const key=noticeId(id);await verifyNoticeTransaction(tx,this.masterDatabase,false);
  const rows=await tx.query(`SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE id=$1::uuid AND deleted_at IS NULL`,[key]);active(tx);
  invariant(Array.isArray(rows)&&rows.length<=1,'NOTICES.ROW.INVALID');if(rows.length===0)return null;
  const item=mapNotice(rows[0]);invariant(item.id===key&&item.deletedAt===null,'NOTICES.ROW.INVALID');return item;
 }
}
