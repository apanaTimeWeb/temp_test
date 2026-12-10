// RESPONSIBILITY: Atomic actor-owned onboarding handoff to canonical library draft owner. No provisioning or tenant-side writes.
// FLOW: superadmin-libraries-onboarding-setup-handoff.factory.ts -> SuperadminLibrariesOnboardingSetupHandoffRepository -> PostgreSQL (superadmin_libraries_onboarding_setups, changed, libraries)

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import {CoreLibraryDraftRepository,snapshotLibraryDraft,type LibraryReceipt} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

import {mapSetup} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-draft-input.domain.js';
import {active,verifySetupTx,setupColumns,type SetupTx} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-read.repository.js';

export interface HandoffEvidence {readonly setupId:string;readonly setupRevision:number;readonly libraryId:string|null;readonly libraryRevision:number|null;readonly libraryStatus:string|null}
const rev=(x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=2147483647;
export function handoffCode(input:unknown):string{
 invariant(input!==null&&typeof input==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(input))&&Reflect.ownKeys(input).length===1,'ONBOARDING.HANDOFF.INVALID');
 const d=Object.getOwnPropertyDescriptor(input,'code');invariant(d&&'value' in d,'ONBOARDING.HANDOFF.INVALID');return snapshotLibraryDraft({code:d.value,name:'draft',city:'draft'}).code;
}
/**
 * superadmin-libraries-onboarding-setup-handoff.repository implementation.
 */
export class SuperadminLibrariesOnboardingSetupHandoffRepository {
 private readonly owner:CoreLibraryDraftRepository;
 constructor(private readonly db:string){invariant(databaseName(db),'ONBOARDING.DATABASE.INVALID');this.owner=new CoreLibraryDraftRepository(db);}
 async handoff(tx:SetupTx,actor:string,id:string,expected:number,code:string):Promise<Readonly<LibraryReceipt>>{
  invariant(uuid(actor)&&uuid(id)&&rev(expected)&&expected<2147483647,'ONBOARDING.HANDOFF.INVALID');const safeCode=handoffCode({code});await verifySetupTx(tx,this.db,true);
  // Lock one unlinked draft first; concurrent keys serialize. The library is created only after this evidence is valid.
  const rows=await tx.query('SELECT '+setupColumns+' FROM public.superadmin_libraries_onboarding_setups WHERE id=$1::uuid AND created_by_id=$2::uuid AND library_id IS NULL AND deleted_at IS NULL FOR UPDATE',[id,actor]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===1,'ONBOARDING.HANDOFF.CONFLICT');const draft=mapSetup(rows[0],actor);invariant(draft.id===id&&draft.revision===expected,'ONBOARDING.HANDOFF.CONFLICT');
  const library=await this.owner.create(tx,{code:safeCode,name:draft.libraryName,city:draft.city});active(tx);
  // Preserve wizard contents; seat, shift, fee plan and tax fields are not provisioned or copied into other owners.
  const linked=await tx.query('WITH changed AS (UPDATE public.superadmin_libraries_onboarding_setups SET library_id=$3::uuid,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND created_by_id=$2::uuid AND revision=$4 AND library_id IS NULL AND deleted_at IS NULL RETURNING id::text AS id,library_id::text AS library_id,revision) SELECT * FROM changed',[id,actor,library.id,expected]);active(tx);
  invariant(Array.isArray(linked)&&linked.length===1&&linked[0]?.id===id&&linked[0]?.library_id===library.id&&linked[0]?.revision===expected+1,'ONBOARDING.HANDOFF.CONFLICT');return library;
 }
 async evidence(tx:SetupTx,actor:string,id:string):Promise<Readonly<HandoffEvidence>|null>{
  invariant(uuid(actor)&&uuid(id),'ONBOARDING.HANDOFF.INVALID');await verifySetupTx(tx,this.db,false);
  const rows=await tx.query('SELECT s.id::text AS setup_id,s.revision AS setup_revision,s.library_id::text AS library_id,l.id::text AS joined_id,l.revision AS library_revision,l.status AS library_status FROM public.superadmin_libraries_onboarding_setups s LEFT JOIN public.libraries l ON l.id=s.library_id AND l.deleted_at IS NULL WHERE s.id=$1::uuid AND s.created_by_id=$2::uuid AND s.deleted_at IS NULL',[id,actor]);active(tx);
  invariant(Array.isArray(rows)&&rows.length<=1,'ONBOARDING.HANDOFF.EVIDENCE_INVALID');if(!rows.length)return null;const r=rows[0];
  invariant(r.setup_id===id&&rev(r.setup_revision),'ONBOARDING.HANDOFF.EVIDENCE_INVALID');
  invariant(r.library_id===null?r.joined_id===null&&r.library_revision===null&&r.library_status===null:uuid(r.library_id)&&r.joined_id===r.library_id&&rev(r.library_revision)&&['DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED'].includes(r.library_status),'ONBOARDING.HANDOFF.EVIDENCE_INVALID');
  return Object.freeze({setupId:id,setupRevision:r.setup_revision,libraryId:r.library_id,libraryRevision:r.library_revision,libraryStatus:r.library_status});
 }
}
