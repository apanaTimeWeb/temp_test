// RESPONSIBILITY: Read only the actor's unlinked onboarding drafts; no cross-tenant reads.
// FLOW: SuperadminLibrariesOnboardingSetupHandoffRepository | SuperadminLibrariesOnboardingSetupWriteRepository | superadmin-libraries-onboarding-setup-handoff.factory.ts | superadmin-libraries-onboarding-setup-runtime.factory.ts -> SuperadminLibrariesOnboardingSetupReadRepository -> PostgreSQL (superadmin_libraries_onboarding_setups)

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

import {mapSetup,type SetupRecord} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-draft-input.domain.js';

export interface SetupTx {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,args?:unknown[]):Promise<unknown>}
export function active(tx:SetupTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'ONBOARDING.TRANSACTION.REQUIRED');}
export async function verifySetupTx(tx:SetupTx,db:string,write:boolean):Promise<void>{active(tx);const r=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only");active(tx);invariant(Array.isArray(r)&&r.length===1&&r[0]?.name===db&&r[0]?.isolation===(write?'read committed':'repeatable read')&&(!write||r[0]?.read_only==='off'),'ONBOARDING.DATABASE.MISMATCH');}
export const setupColumns='id::text AS id,created_by_id::text AS created_by_id,library_id,deleted_at,library_name,address,city,gst,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision';
const scope='created_by_id=$1::uuid AND library_id IS NULL AND deleted_at IS NULL';
/**
 * superadmin-libraries-onboarding-setup-read.repository implementation.
 */
export class SuperadminLibrariesOnboardingSetupReadRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'ONBOARDING.DATABASE.INVALID');}
 async list(tx:SetupTx,actor:string,page:number,limit:number):Promise<Readonly<{page:number;limit:number;total:number;items:readonly Readonly<SetupRecord>[]}>>{invariant(uuid(actor)&&Number.isInteger(page)&&page>=1&&page<=10000&&Number.isInteger(limit)&&limit>=1&&limit<=100,'ONBOARDING.READ.INVALID');await verifySetupTx(tx,this.db,false);const c=await tx.query('SELECT count(*)::text AS total FROM public.superadmin_libraries_onboarding_setups WHERE '+scope,[actor]);active(tx);invariant(Array.isArray(c)&&c.length===1&&typeof c[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(c[0].total),'ONBOARDING.READ.EVIDENCE_INVALID');const total=Number(c[0].total),offset=(page-1)*limit;invariant(Number.isSafeInteger(total),'ONBOARDING.READ.EVIDENCE_INVALID');const r=await tx.query('SELECT '+setupColumns+' FROM public.superadmin_libraries_onboarding_setups WHERE '+scope+' ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3',[actor,limit,offset]);active(tx);invariant(Array.isArray(r)&&r.length===Math.min(limit,Math.max(0,total-offset)),'ONBOARDING.READ.EVIDENCE_INVALID');const items=r.map(x=>mapSetup(x,actor));invariant(new Set(items.map(x=>x.id)).size===items.length,'ONBOARDING.READ.EVIDENCE_INVALID');return Object.freeze({page,limit,total,items:Object.freeze(items)});}
 async detail(tx:SetupTx,actor:string,id:string):Promise<Readonly<SetupRecord>|null>{invariant(uuid(actor)&&uuid(id),'ONBOARDING.READ.INVALID');await verifySetupTx(tx,this.db,false);const r=await tx.query('SELECT '+setupColumns+' FROM public.superadmin_libraries_onboarding_setups WHERE '+scope+' AND id=$2::uuid',[actor,id]);active(tx);invariant(Array.isArray(r)&&r.length<=1,'ONBOARDING.READ.EVIDENCE_INVALID');if(!r.length)return null;const mapped=mapSetup(r[0],actor);invariant(mapped.id===id,'ONBOARDING.READ.EVIDENCE_INVALID');return mapped;}
}
