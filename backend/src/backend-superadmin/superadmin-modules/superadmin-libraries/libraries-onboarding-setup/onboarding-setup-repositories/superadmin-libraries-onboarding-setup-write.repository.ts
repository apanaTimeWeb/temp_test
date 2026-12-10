// RESPONSIBILITY: Save immutable unlinked drafts with actor ownership and revision CAS; no provisioning.
// FLOW: superadmin-libraries-onboarding-setup-runtime.factory.ts -> SuperadminLibrariesOnboardingSetupWriteRepository -> PostgreSQL (superadmin_libraries_onboarding_setups, changed)

import {randomUUID} from 'node:crypto';

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

import {snapshotSetup,mapSetup,type SetupInput} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-draft-input.domain.js';
import {active,verifySetupTx,setupColumns,type SetupTx} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-read.repository.js';

/**
 * superadmin-libraries-onboarding-setup-write.repository implementation.
 */
export class SuperadminLibrariesOnboardingSetupWriteRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'ONBOARDING.DATABASE.INVALID');}
 async save(tx:SetupTx,actor:string,id:string|null,expected:number|null,input:SetupInput):Promise<Readonly<{id:string;revision:number}>>{
  invariant(uuid(actor)&&(id===null?expected===null:uuid(id)&&typeof expected==='number'&&Number.isInteger(expected)&&expected>=0&&expected<2147483647),'ONBOARDING.DRAFT.INVALID');const d=snapshotSetup(input,true),key=id??randomUUID();await verifySetupTx(tx,this.db,true);
  const params=[key,actor,d.libraryName,d.address,d.city,d.gst,d.seatCount,d.seatPrefix,JSON.stringify(d.shifts),JSON.stringify(d.plans)];
  const sql=id===null?"INSERT INTO public.superadmin_libraries_onboarding_setups(id,created_by_id,library_name,address,city,gst,seat_count,seat_prefix,shift_draft,plan_draft,workflow_view,revision) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,'overview',0) RETURNING "+setupColumns:"WITH changed AS (UPDATE public.superadmin_libraries_onboarding_setups SET library_name=$3,address=$4,city=$5,gst=$6,seat_count=$7,seat_prefix=$8,shift_draft=$9::jsonb,plan_draft=$10::jsonb,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND created_by_id=$2::uuid AND revision=$11 AND library_id IS NULL AND deleted_at IS NULL RETURNING "+setupColumns+") SELECT * FROM changed";
  const rows=await tx.query(sql,id===null?params:[...params,expected]);active(tx);invariant(Array.isArray(rows)&&rows.length===1,'ONBOARDING.DRAFT.CONFLICT');const r=mapSetup(rows[0],actor);const revision=expected===null?0:expected+1;invariant(r.id===key&&r.revision===revision&&JSON.stringify(snapshotSetup({libraryName:r.libraryName,address:r.address,city:r.city,gst:r.gst,seatCount:r.seatCount,seatPrefix:r.seatPrefix,shifts:r.shifts,plans:r.plans,workflowView:r.workflowView},true))===JSON.stringify(d),'ONBOARDING.DRAFT.EVIDENCE_INVALID');return Object.freeze({id:key,revision});
 }
}
