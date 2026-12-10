// RESPONSIBILITY: Persist only unactivated subscription drafts using authoritative plan price and revision locks.
// FLOW: superadmin-subscriptions-overview-runtime.factory.ts -> SuperadminSubscriptionsOverviewWriteRepository -> PostgreSQL (superadmin_saas_plans, libraries, superadmin_saas_subscriptions, changed)

import {randomUUID} from 'node:crypto';

import {databaseName,invariant} from '@/core/database/database-policy.js';

import {draftInput,minor,currency,subId,revision,type DraftInput} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-subscription.domain.js';
import {active,verify,type SubscriptionTx} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-transaction.repository.js';

export interface DraftReceipt {readonly id:string;readonly revision:number}
export interface DraftBasis {readonly recurringAmountMinor:string;readonly currency:string}
/**
 * superadmin-subscriptions-overview-write.repository implementation.
 */
export class SuperadminSubscriptionsOverviewWriteRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'SUBSCRIPTIONS.DATABASE.INVALID');}
 async lockBasis(tx:SubscriptionTx,library:string,input:DraftInput):Promise<Readonly<DraftBasis>>{
  const id=subId(library),d=draftInput(input);await verify(tx,this.db,true);
  // Lock plan before library/subscription to serialize with catalog lifecycle checks.
  const plan=await tx.query("SELECT id,revision,currency,CASE $2 WHEN 'MONTHLY' THEN monthly_minor WHEN 'HALF_YEARLY' THEN half_yearly_minor WHEN 'YEARLY' THEN yearly_minor END::text AS amount FROM public.superadmin_saas_plans WHERE id=$1::uuid AND revision=$3 AND active IS TRUE AND deleted_at IS NULL AND current_database()=$4 FOR SHARE",[d.planId,d.billingCycle,d.planRevision,this.db]);active(tx);
  invariant(Array.isArray(plan)&&plan.length===1&&plan[0]?.id===d.planId&&plan[0]?.revision===d.planRevision,'SUBSCRIPTIONS.PLAN.STALE_OR_UNAVAILABLE');
  const basis=Object.freeze({recurringAmountMinor:minor(plan[0].amount),currency:currency(plan[0].currency)});
  const rows=await tx.query('SELECT id FROM public.libraries WHERE id=$1::uuid AND deleted_at IS NULL AND current_database()=$2 FOR SHARE',[id,this.db]);active(tx);invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===id,'SUBSCRIPTIONS.LIBRARY.UNAVAILABLE');return basis;
 }
 private receipt(tx:SubscriptionTx,rows:unknown,id:string,rev:number):Readonly<DraftReceipt>{active(tx);invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===id&&rows[0]?.revision===rev,'SUBSCRIPTIONS.WRITE.STALE_OR_INVALID');return Object.freeze({id,revision:rev});}
 async create(tx:SubscriptionTx,library:string,input:DraftInput):Promise<Readonly<DraftReceipt>>{
  const lib=subId(library),d=draftInput(input),basis=await this.lockBasis(tx,lib,d),id=randomUUID();
  const rows=await tx.query("INSERT INTO public.superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,expires_at,recurring_amount_minor,currency,revision) SELECT $1::uuid,$2::uuid,$3::uuid,$4,'DRAFT',$5::timestamptz,$6::timestamptz,$7::bigint,$8,0 WHERE current_database()=$9 RETURNING id,revision",[id,lib,d.planId,d.billingCycle,d.startsAt,d.expiresAt,basis.recurringAmountMinor,basis.currency,this.db]);return this.receipt(tx,rows,id,0);
 }
 async replace(tx:SubscriptionTx,library:string,id:string,expected:number,input:DraftInput):Promise<Readonly<DraftReceipt>>{
  const lib=subId(library),key=subId(id),rev=revision(expected),d=draftInput(input);invariant(rev<2147483647,'SUBSCRIPTIONS.REVISION.EXHAUSTED');const basis=await this.lockBasis(tx,lib,d);
  const rows=await tx.query("SELECT id FROM public.superadmin_saas_subscriptions WHERE id=$1::uuid AND library_id=$2::uuid AND revision=$3 AND status='DRAFT' AND deleted_at IS NULL AND renewal_date IS NULL AND grace_period_days IS NULL AND auto_renewal IS NULL AND discount_percent IS NULL AND current_database()=$4 FOR UPDATE",[key,lib,rev,this.db]);active(tx);invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===key,'SUBSCRIPTIONS.WRITE.STALE_OR_INVALID');
  const result=await tx.query("WITH changed AS (UPDATE public.superadmin_saas_subscriptions SET plan_id=$4::uuid,billing_cycle=$5,starts_at=$6::timestamptz,expires_at=$7::timestamptz,recurring_amount_minor=$8::bigint,currency=$9,updated_at=clock_timestamp(),revision=revision+1 WHERE id=$1::uuid AND library_id=$2::uuid AND revision=$3 AND status='DRAFT' AND deleted_at IS NULL AND renewal_date IS NULL AND grace_period_days IS NULL AND auto_renewal IS NULL AND discount_percent IS NULL AND current_database()=$10 RETURNING id,revision) SELECT id,revision FROM changed",[key,lib,rev,d.planId,d.billingCycle,d.startsAt,d.expiresAt,basis.recurringAmountMinor,basis.currency,this.db]);return this.receipt(tx,result,key,rev+1);
 }
}
