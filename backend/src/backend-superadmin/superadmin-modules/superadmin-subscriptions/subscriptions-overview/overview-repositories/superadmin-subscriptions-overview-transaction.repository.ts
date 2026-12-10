// RESPONSIBILITY: Assert MASTER_DB identity and transaction isolation for subscription owner SQL.
// FLOW: SuperadminSubscriptionsOverviewReadRepository | SuperadminSubscriptionsOverviewWriteRepository | superadmin-subscriptions-overview-runtime.factory.ts -> superadmin-subscriptions-overview-transaction.repository.ts -> PostgreSQL

/**
 * superadmin-subscriptions-overview-transaction.repository module.
 */

import {databaseName,invariant} from '@/core/database/database-policy.js';

export interface SubscriptionTx {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,params?:unknown[]):Promise<unknown>}
export function active(tx:SubscriptionTx):void {invariant(tx.queryRunner?.isTransactionActive===true,'SUBSCRIPTIONS.TRANSACTION.REQUIRED');}
export async function verify(tx:SubscriptionTx,db:string,write:boolean):Promise<void>{
 invariant(databaseName(db),'SUBSCRIPTIONS.DATABASE.INVALID');active(tx);const rows=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");active(tx);
 invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.name===db&&rows[0]?.isolation===(write?'read committed':'repeatable read')&&(!write||rows[0]?.read_only==='off'),'SUBSCRIPTIONS.DATABASE.MISMATCH');
}
