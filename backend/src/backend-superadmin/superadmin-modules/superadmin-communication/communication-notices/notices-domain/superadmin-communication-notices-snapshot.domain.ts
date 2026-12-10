// RESPONSIBILITY: Validate stored notice metadata and bounded internal read/write inputs, not audience or public DTOs.
// FLOW: SuperadminCommunicationNoticesCommandService | SuperadminCommunicationNoticesQueryService | SuperadminCommunicationNoticesReadRepository | SuperadminCommunicationNoticesWriteRepository -> superadmin-communication-notices-snapshot.domain.ts

import {uuid,invariant} from '@/core/database/database-policy.js';

import {validateNoticeMetadata,type NoticeMetadata} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';

export interface NoticeSnapshot extends NoticeMetadata {readonly id:string;readonly postedById:string|null;readonly revision:number;readonly createdAt:string;readonly updatedAt:string;readonly deletedAt:string|null}
export interface NoticePage {readonly items:readonly NoticeSnapshot[];readonly page:number;readonly limit:number;readonly total:number}
export function noticeId(value:unknown):string {invariant(uuid(value),'NOTICES.ID.INVALID');return value.toLowerCase();}
export function revision(value:unknown):number {invariant(typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=2147483647,'NOTICES.REVISION.INVALID');return value;}
export function pageInput(page:unknown,limit:unknown):Readonly<{page:number;limit:number;offset:number}>{
 invariant(typeof page==='number'&&Number.isSafeInteger(page)&&page>=1&&typeof limit==='number'&&Number.isInteger(limit)&&limit>=1&&limit<=100,'NOTICES.PAGE.INVALID');
 const offset=(page-1)*limit;invariant(Number.isSafeInteger(offset)&&offset<=1000000,'NOTICES.PAGE.INVALID');return Object.freeze({page,limit,offset});
}
function instant(value:unknown):string {invariant(value instanceof Date&&Number.isFinite(Date.prototype.getTime.call(value)),'NOTICES.ROW.INVALID');return new Date(Date.prototype.getTime.call(value)).toISOString();}
export function mapNotice(row:unknown):Readonly<NoticeSnapshot>{
 invariant(row!==null&&typeof row==='object','NOTICES.ROW.INVALID');const r=row as Record<string,unknown>;
 invariant(r.valid_till===null||typeof r.valid_till==='string','NOTICES.ROW.INVALID');
 const metadata=validateNoticeMetadata(r.title,r.message,r.valid_till);
 invariant(metadata.title===r.title&&metadata.message===r.message,'NOTICES.ROW.INVALID');
 const createdAt=instant(r.created_at),updatedAt=instant(r.updated_at),deletedAt=r.deleted_at===null?null:instant(r.deleted_at);
 invariant(updatedAt>=createdAt&&(deletedAt===null||deletedAt>=createdAt),'NOTICES.ROW.INVALID');
 return Object.freeze({...metadata,id:noticeId(r.id),postedById:r.posted_by_id===null?null:noticeId(r.posted_by_id),revision:revision(r.revision),createdAt,updatedAt,deletedAt});
}
export function snapshotMetadata(input:NoticeMetadata):Readonly<NoticeMetadata>{
 invariant(input!==null&&typeof input==='object'&&(input.validTill===null||typeof input.validTill==='string'),'NOTICES.INPUT.INVALID');
 return validateNoticeMetadata(input.title,input.message,input.validTill);
}
