// RESPONSIBILITY: Exact owner-local metadata wire mapping; no derived usage or billing fields.
// FLOW: SuperadminPlansPricingCatalogActivationService | SuperadminPlansPricingCatalogHttpBoundary -> superadmin-plans-pricing-catalog-transport.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

import {own,uuid,validatePlanDraft,type PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {normalizeTierTypeFilter,type PlanListFilters} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';

const fields=[["name","name"],["currency","currency"],["monthlyMinor","monthly_minor"],["yearlyMinor","yearly_minor"],["halfYearlyMinor","half_yearly_minor"],["branchLimit","branch_limit"],["memberLimit","member_limit"],["adminLimit","admin_limit"],["staffLimit","staff_limit"],["seatLimit","seat_limit"],["lockerLimit","locker_limit"],["smsCredits","sms_credits"],["whatsappCredits","whatsapp_credits"],["storageLimitBytes","storage_limit_bytes"],["apiAccess","api_access"],["exportAccess","export_access"],["advancedReports","advanced_reports"],["freeTrial","free_trial"],["trialDays","trial_days"],["backupPolicy","backup_policy"],["supportLevel","support_level"],["tierType","tier_type"],["isPopular","is_popular"],["active","active"]] as const;
const error='PLANS.TRANSPORT.INVALID';
const validationId='00000000-0000-4000-8000-000000000000';
function exact(value:unknown,keys:readonly string[]):void {
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw new InternalServerErrorException(error);
 const actual=Reflect.ownKeys(value);
 if(actual.length!==keys.length||actual.some(k=>typeof k!=='string'||!keys.includes(k)))throw new InternalServerErrorException(error);
}

export function parsePlanWireDraft(input:unknown):Readonly<{draft:Readonly<Record<string,unknown>>;candidate:Readonly<Omit<PlanSnapshot,'id'|'revision'>>}>{
 exact(input,fields.map(f=>f[0]));
 const draft:Record<string,unknown>={};
 for(const [wire,column] of fields){const value=own(input,wire,error);draft[column]=value;}
 let validated:PlanSnapshot;try{validated=validatePlanDraft(validationId,0,draft);}catch{throw new InternalServerErrorException(error);}
 const {id:_id,revision:_revision,...candidate}=validated;
 return Object.freeze({draft:Object.freeze(draft),candidate:Object.freeze(candidate)});
}
export function parsePlanIfMatch(value:unknown):number {
 if(typeof value!=='string'||!/^"(?:0|[1-9][0-9]{0,9})"$/.test(value))throw new InternalServerErrorException(error);
 const revision=Number(value.slice(1,-1));if(!Number.isInteger(revision)||revision<0||revision>=2147483647)throw new InternalServerErrorException(error);
 return revision;
}
export function matchesPlanWireSnapshot(value:unknown,candidate:Readonly<Omit<PlanSnapshot,'id'|'revision'>>,id:string|null,revision:number):boolean {
 try {
  exact(value,['id','revision',...fields.map(f=>f[0])]);
  const actualId=own(value,'id',error);
  if(!uuid(actualId)||(id!==null&&actualId!==id)||own(value,'revision',error)!==revision)return false;
  const draft:Record<string,unknown>={};
  for(const [wire] of fields)draft[wire]=own(value,wire,error);
  const normalized=parsePlanWireDraft(draft).candidate;
  return fields.every(([wire])=>normalized[wire]===candidate[wire]);
 }catch{return false;}
}

/** Extract the optional Rule 117 projection and validated search/tierType filters without passing unknown keys into the page parser. */
export function parsePlanReadProjection(input: unknown, paginated: boolean): Readonly<{format:'json'|'rag';query:Readonly<Record<string,unknown>>;filters:PlanListFilters}> {
 const invalid='VALIDATION.DTO.FAILED';
 if(!input||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new InternalServerErrorException(invalid);
 const query:Record<string,unknown>={};
 let search:string|undefined;
 let tierType:PlanListFilters['tierType'];
 let format:'json'|'rag'='json';
 for(const key of Reflect.ownKeys(input)){
  if(key==='format'){
   const value=own(input,key,invalid);if(value!=='json'&&value!=='rag')throw new InternalServerErrorException(invalid);format=value;
  }else if(paginated&&(key==='page'||key==='limit'))query[key]=own(input,key,invalid);
  else if(paginated&&key==='search'){
   const value=own(input,key,invalid);
   if(typeof value!=='string'||value.length>100||/[\u0000-\u001F\u007F]/.test(value))throw new InternalServerErrorException(invalid);
   const trimmed=value.trim();if(trimmed.length>0)search=trimmed;
  }else if(paginated&&key==='tierType'){
   const value=own(input,key,invalid);
   if(typeof value==='string'&&value.trim().toUpperCase()==='ALL')continue;
   const normalized=normalizeTierTypeFilter(value);
   if(!normalized)throw new InternalServerErrorException(invalid);
   tierType=normalized;
  }
  else throw new InternalServerErrorException(invalid);
 }
 const filters:PlanListFilters={...(search?{search}:{}),...(tierType?{tierType}:{})};
 return Object.freeze({format,query:Object.freeze(query),filters:Object.freeze(filters)});
}
