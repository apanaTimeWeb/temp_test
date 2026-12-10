// RESPONSIBILITY: Conditional metadata-only CAS persistence; deployed migration still blocks writes until owner activation.
// FLOW: SuperadminCommunicationNoticesCommandService | superadmin-communication-notices-runtime.factory.ts -> SuperadminCommunicationNoticesWriteRepository -> PostgreSQL (superadmin_communication_notices, changed)

import {randomUUID} from 'node:crypto';

import {databaseName,invariant} from '@/core/database/database-policy.js';

import {mapNotice,noticeId,revision,snapshotMetadata,type NoticeSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-snapshot.domain.js';
import {active,noticeColumns,verifyNoticeTransaction,type NoticeTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';

import type {NoticeMetadata} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';

/**
 * superadmin-communication-notices-write.repository implementation.
 */
export class SuperadminCommunicationNoticesWriteRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'NOTICES.DATABASE.INVALID');}
 async create(tx:NoticeTransaction,actorId:unknown,input:NoticeMetadata):Promise<Readonly<NoticeSnapshot>>{
  const actor=noticeId(actorId),draft=snapshotMetadata(input),id=randomUUID();await verifyNoticeTransaction(tx,this.masterDatabase,true);
  const rows=await tx.query(`WITH changed AS (INSERT INTO public.superadmin_communication_notices(id,title,message,valid_till,posted_by_id,revision) VALUES($1::uuid,$2,$3,$4::date,$5::uuid,0) RETURNING *) SELECT ${noticeColumns} FROM changed`,[id,draft.title,draft.message,draft.validTill,actor]);
  const result=this.result(tx,rows,id,0,false);invariant(result.postedById===actor&&result.title===draft.title&&result.message===draft.message&&result.validTill===draft.validTill,'NOTICES.WRITE.INVALID');return result;
 }
 async lockCurrent(tx:NoticeTransaction,id:unknown,expected:unknown):Promise<Readonly<NoticeSnapshot>>{
  const key=noticeId(id),rev=revision(expected);invariant(rev<2147483647,'NOTICES.REVISION.EXHAUSTED');await verifyNoticeTransaction(tx,this.masterDatabase,true);
  const rows=await tx.query(`SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE id=$1::uuid AND deleted_at IS NULL FOR UPDATE`,[key]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===1,'NOTICES.NOT_FOUND');const row=mapNotice(rows[0]);invariant(row.id===key&&row.deletedAt===null,'NOTICES.ROW.INVALID');invariant(row.revision===rev,'NOTICES.REVISION.CONFLICT');return row;
 }
 async replace(tx:NoticeTransaction,id:unknown,expected:unknown,input:NoticeMetadata):Promise<Readonly<NoticeSnapshot>>{
  const key=noticeId(id),rev=revision(expected),draft=snapshotMetadata(input);invariant(rev<2147483647,'NOTICES.REVISION.EXHAUSTED');await verifyNoticeTransaction(tx,this.masterDatabase,true);
  const rows=await tx.query(`WITH changed AS (UPDATE public.superadmin_communication_notices SET title=$3,message=$4,valid_till=$5::date,revision=revision+1,updated_at=GREATEST(updated_at,clock_timestamp()) WHERE id=$1::uuid AND revision=$2 AND deleted_at IS NULL RETURNING *) SELECT ${noticeColumns} FROM changed`,[key,rev,draft.title,draft.message,draft.validTill]);
  const result=this.result(tx,rows,key,rev+1,false);invariant(result.title===draft.title&&result.message===draft.message&&result.validTill===draft.validTill,'NOTICES.WRITE.INVALID');return result;
 }
 async softDelete(tx:NoticeTransaction,id:unknown,expected:unknown):Promise<Readonly<NoticeSnapshot>>{
  const key=noticeId(id),rev=revision(expected);invariant(rev<2147483647,'NOTICES.REVISION.EXHAUSTED');await verifyNoticeTransaction(tx,this.masterDatabase,true);
  const rows=await tx.query(`WITH changed AS (UPDATE public.superadmin_communication_notices SET deleted_at=GREATEST(updated_at,statement_timestamp()),updated_at=GREATEST(updated_at,statement_timestamp()),revision=revision+1 WHERE id=$1::uuid AND revision=$2 AND deleted_at IS NULL RETURNING *) SELECT ${noticeColumns} FROM changed`,[key,rev]);
  return this.result(tx,rows,key,rev+1,true);
 }
 private result(tx:NoticeTransaction,rows:unknown,id:string,rev:number,deleted:boolean):Readonly<NoticeSnapshot>{
  active(tx);invariant(Array.isArray(rows)&&rows.length===1,'NOTICES.WRITE.CONFLICT');const result=mapNotice(rows[0]);invariant(result.id===id&&result.revision===rev&&(result.deletedAt!==null)===deleted,'NOTICES.WRITE.INVALID');return result;
 }
}
