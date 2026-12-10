// RESPONSIBILITY: Validate owner-local subscription snapshots and draft inputs without inventing lifecycle policy.
// FLOW: SuperadminSubscriptionsOverviewReadRepository | SuperadminSubscriptionsOverviewSubscriptionMapper | SuperadminSubscriptionsOverviewWriteRepository | superadmin-subscriptions-overview-runtime.factory.ts -> superadmin-subscriptions-overview-subscription.domain.ts

import {invariant,uuid} from '@/core/database/database-policy.js';

export const cycles=['MONTHLY','HALF_YEARLY','YEARLY'] as const;
export const statuses=['DRAFT','TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED','CANCELLED','EXPIRED'] as const;
export type Cycle=typeof cycles[number];export type Status=typeof statuses[number];
export interface DraftInput {readonly planId:string;readonly planRevision:number;readonly billingCycle:Cycle;readonly startsAt:string;readonly expiresAt:string|null}
export interface SubscriptionSnapshot {readonly id:string;readonly libraryId:string;readonly planId:string;readonly libraryName:string;readonly planName:string;readonly status:Status;readonly billingCycle:Cycle;readonly startsAt:string;readonly expiresAt:string|null;readonly renewalDate:string|null;readonly recurringAmountMinor:string|null;readonly currency:string|null;readonly gracePeriodDays:number|null;readonly autoRenewal:boolean|null;readonly discountPercent:string|null;readonly revision:number}
export interface SubscriptionPage {readonly page:number;readonly limit:number;readonly total:number;readonly items:readonly SubscriptionSnapshot[]}
export const subId=(v:unknown):string=>{invariant(uuid(v),'SUBSCRIPTIONS.INPUT.INVALID');return v.toLowerCase();};
export function revision(v:unknown):number {invariant(typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=2147483647,'SUBSCRIPTIONS.INPUT.INVALID');return v;}
export function minor(v:unknown):string {invariant(typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n,'SUBSCRIPTIONS.MONEY.INVALID');return v;}
export function currency(v:unknown):string {invariant(typeof v==='string'&&/^[A-Z]{3}$/.test(v),'SUBSCRIPTIONS.MONEY.INVALID');return v;}
function instant(v:unknown):string {invariant(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&!v.startsWith('0000-'),'SUBSCRIPTIONS.DATE.INVALID');const d=new Date(v);invariant(Number.isFinite(d.getTime())&&d.toISOString()===v,'SUBSCRIPTIONS.DATE.INVALID');return v;}
function dateOnly(v:unknown):string {invariant(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),'SUBSCRIPTIONS.DATE.INVALID');instant(v+'T00:00:00.000Z');return v;}
function cycle(v:unknown):Cycle {invariant(typeof v==='string'&&cycles.some(x=>x===v),'SUBSCRIPTIONS.INPUT.INVALID');return v as Cycle;}
function status(v:unknown):Status {invariant(typeof v==='string'&&statuses.some(x=>x===v),'SUBSCRIPTIONS.EVIDENCE.INVALID');return v as Status;}
function own(v:object,k:string):unknown {const d=Object.getOwnPropertyDescriptor(v,k);invariant(d&&'value' in d&&d.enumerable,'SUBSCRIPTIONS.INPUT.INVALID');return d.value;}
export function draftInput(v:unknown):Readonly<DraftInput> {
 invariant(v!==null&&typeof v==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===5,'SUBSCRIPTIONS.INPUT.INVALID');
 const startsAt=instant(own(v,'startsAt')),end=own(v,'expiresAt'),expiresAt=end===null?null:instant(end);
 invariant(expiresAt===null||expiresAt>startsAt,'SUBSCRIPTIONS.DATE.INVALID');return Object.freeze({planId:subId(own(v,'planId')),planRevision:revision(own(v,'planRevision')),billingCycle:cycle(own(v,'billingCycle')),startsAt,expiresAt});
}
export function pageInput(page:number,limit:number):void {invariant(Number.isSafeInteger(page)&&page>=1&&Number.isSafeInteger(limit)&&limit>=1&&limit<=100&&(page-1)*limit<=10000,'SUBSCRIPTIONS.PAGE.INVALID');}
function name(v:unknown):string {invariant(typeof v==='string'&&v.trim().length>0&&v.length<=4096,'SUBSCRIPTIONS.EVIDENCE.INVALID');return v;}
function percent(v:unknown):string|null {if(v===null)return null;invariant(typeof v==='string'&&/^(0|[1-9][0-9]{0,2})\.[0-9]{4}$/.test(v)&&Number(v)<=100,'SUBSCRIPTIONS.EVIDENCE.INVALID');return v;}
export function mapSubscription(r:Record<string,unknown>):Readonly<SubscriptionSnapshot>{
 const startsAt=instant(r.starts_at),expiresAt=r.expires_at===null?null:instant(r.expires_at),state=status(r.status);
 invariant(expiresAt===null||expiresAt>startsAt,'SUBSCRIPTIONS.EVIDENCE.INVALID');
 const amount=r.recurring_amount_minor===null?null:minor(r.recurring_amount_minor),code=r.currency===null?null:currency(r.currency);
 invariant((amount===null&&code===null&&(state==='DRAFT'||state==='TRIAL'))||(amount!==null&&code!==null),'SUBSCRIPTIONS.EVIDENCE.INVALID');
 invariant(r.auto_renewal===null||typeof r.auto_renewal==='boolean','SUBSCRIPTIONS.EVIDENCE.INVALID');
 return Object.freeze({id:subId(r.id),libraryId:subId(r.library_id),planId:subId(r.plan_id),libraryName:name(r.library_name),planName:name(r.plan_name),status:state,billingCycle:cycle(r.billing_cycle),startsAt,expiresAt,renewalDate:r.renewal_date===null?null:dateOnly(r.renewal_date),recurringAmountMinor:amount,currency:code,gracePeriodDays:r.grace_period_days===null?null:revision(r.grace_period_days),autoRenewal:r.auto_renewal,discountPercent:percent(r.discount_percent),revision:revision(r.revision)});
}
