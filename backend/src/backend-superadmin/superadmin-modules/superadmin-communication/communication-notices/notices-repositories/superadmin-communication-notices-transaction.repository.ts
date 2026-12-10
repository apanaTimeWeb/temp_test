// RESPONSIBILITY: Assert the owner transaction identity, isolation and write/read mode before any notice SQL.
// FLOW: SuperadminCommunicationNoticesCommandService | SuperadminCommunicationNoticesQueryService | SuperadminCommunicationNoticesReadRepository | SuperadminCommunicationNoticesWriteRepository | +1 more -> superadmin-communication-notices-transaction.repository.ts -> PostgreSQL

/**
 * superadmin-communication-notices-transaction.repository module.
 */

import {databaseName,invariant} from '@/core/database/database-policy.js';

export interface NoticeTransaction {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface NoticeReadSource {transaction<T>(isolation:'REPEATABLE READ',work:(tx:NoticeTransaction)=>Promise<T>):Promise<T>}
export function active(tx:NoticeTransaction):void {invariant(tx?.queryRunner?.isTransactionActive===true,'NOTICES.TRANSACTION_REQUIRED');}
export async function verifyNoticeTransaction(tx:NoticeTransaction,masterDatabase:string,write:boolean):Promise<void>{
 invariant(databaseName(masterDatabase),'NOTICES.DATABASE.INVALID');active(tx);
 const rows=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only");active(tx);
 invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.name===masterDatabase&&rows[0]?.isolation===(write?'read committed':'repeatable read')&&(!write||rows[0]?.read_only==='off'),'NOTICES.DATABASE.MISMATCH');
}
export const noticeColumns='id,title,message,valid_till::text AS valid_till,posted_by_id,revision,created_at,updated_at,deleted_at';
