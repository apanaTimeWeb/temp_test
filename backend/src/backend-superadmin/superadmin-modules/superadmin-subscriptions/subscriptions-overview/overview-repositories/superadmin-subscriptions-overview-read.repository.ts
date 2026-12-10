// RESPONSIBILITY: Library-scoped internal subscription reads with fixed SQL and consistent numbered pagination.
// FLOW: superadmin-subscriptions-overview-runtime.factory.ts -> SuperadminSubscriptionsOverviewReadRepository -> PostgreSQL (superadmin_saas_subscriptions, libraries, superadmin_saas_plans)

import {invariant,databaseName} from '@/core/database/database-policy.js';

import {subId,pageInput,mapSubscription,type SubscriptionSnapshot,type SubscriptionPage} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-subscription.domain.js';
import {active,verify,type SubscriptionTx} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-transaction.repository.js';

const projection=`s.id,s.library_id,s.plan_id,l.name AS library_name,p.name AS plan_name,s.status,s.billing_cycle,to_char(s.starts_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS starts_at,to_char(s.expires_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS expires_at,s.renewal_date::text AS renewal_date,s.recurring_amount_minor::text AS recurring_amount_minor,s.currency,s.grace_period_days,s.auto_renewal,s.discount_percent::text AS discount_percent,s.revision`;
const scope=" FROM public.superadmin_saas_subscriptions s JOIN public.libraries l ON l.id=s.library_id JOIN public.superadmin_saas_plans p ON p.id=s.plan_id WHERE s.library_id=$1::uuid AND s.deleted_at IS NULL AND l.deleted_at IS NULL AND current_database()=$2";
/**
 * superadmin-subscriptions-overview-read.repository implementation.
 */
export class SuperadminSubscriptionsOverviewReadRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'SUBSCRIPTIONS.DATABASE.INVALID');}
 async list(tx:SubscriptionTx,libraryId:string,page:number,limit:number):Promise<Readonly<SubscriptionPage>>{
  const library=subId(libraryId);pageInput(page,limit);await verify(tx,this.db,false);
  const counts=await tx.query('SELECT count(*)::text AS total'+scope,[library,this.db]);active(tx);
  invariant(Array.isArray(counts)&&counts.length===1&&typeof counts[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(counts[0].total),'SUBSCRIPTIONS.EVIDENCE.INVALID');
  const total=Number(counts[0].total),offset=(page-1)*limit;invariant(Number.isSafeInteger(total),'SUBSCRIPTIONS.EVIDENCE.INVALID');
  const rows=await tx.query('SELECT '+projection+scope+' ORDER BY s.created_at DESC,s.id DESC LIMIT $3 OFFSET $4',[library,this.db,limit,offset]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===Math.min(limit,Math.max(0,total-offset)),'SUBSCRIPTIONS.EVIDENCE.INVALID');const items=rows.map(mapSubscription);
  invariant(items.every(x=>x.libraryId===library)&&new Set(items.map(x=>x.id)).size===items.length,'SUBSCRIPTIONS.EVIDENCE.INVALID');return Object.freeze({page,limit,total,items:Object.freeze(items)});
 }
 async detail(tx:SubscriptionTx,libraryId:string,id:string):Promise<Readonly<SubscriptionSnapshot>|null>{
  const library=subId(libraryId),key=subId(id);await verify(tx,this.db,false);
  const rows=await tx.query('SELECT '+projection+scope+' AND s.id=$3::uuid',[library,this.db,key]);active(tx);invariant(Array.isArray(rows)&&rows.length<=1,'SUBSCRIPTIONS.EVIDENCE.INVALID');if(rows.length===0)return null;
  const item=mapSubscription(rows[0]);invariant(item.libraryId===library&&item.id===key,'SUBSCRIPTIONS.EVIDENCE.INVALID');return item;
 }
}
