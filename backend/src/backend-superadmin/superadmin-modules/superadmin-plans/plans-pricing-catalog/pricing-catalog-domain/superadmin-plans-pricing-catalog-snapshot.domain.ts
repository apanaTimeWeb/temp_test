// RESPONSIBILITY: Validate authoritative plan persistence without rounding money or inventing defaults.
// FLOW: SuperadminPlansPricingCatalogActivationService | SuperadminPlansPricingCatalogHttpBoundary | SuperadminPlansPricingCatalogPlanListQueryService | SuperadminPlansPricingCatalogQueryActivationService | +7 more -> superadmin-plans-pricing-catalog-snapshot.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export interface PlanSnapshot {
 readonly id:string;readonly revision:number;readonly name:string;readonly currency:string;
 readonly monthlyMinor:string;readonly yearlyMinor:string|null;readonly halfYearlyMinor:string|null;
 readonly branchLimit:number|null;readonly memberLimit:number|null;readonly adminLimit:number|null;readonly staffLimit:number|null;readonly seatLimit:number|null;readonly lockerLimit:number|null;
 readonly smsCredits:number|null;readonly whatsappCredits:number|null;readonly storageLimitBytes:string|null;
 readonly apiAccess:boolean|null;readonly exportAccess:boolean|null;readonly advancedReports:boolean|null;
 readonly freeTrial:boolean|null;readonly trialDays:number|null;readonly backupPolicy:string|null;
 readonly supportLevel:string|null;readonly tierType:string|null;readonly isPopular:boolean;readonly active:boolean;
}
const err='PLANS.SNAPSHOT.INVALID';
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function own(row:unknown,key:string,error=err):unknown {const d=row&&typeof row==='object'&&!Array.isArray(row)?Object.getOwnPropertyDescriptor(row,key):undefined;if(!d||!('value'in d))throw new InternalServerErrorException(error);return d.value;}
function integer(v:unknown):number {if(typeof v!=='number'||!Number.isInteger(v)||v<0||v>2147483647)throw new InternalServerErrorException(err);return v;}
function flag(v:unknown):boolean {if(typeof v!=='boolean')throw new InternalServerErrorException(err);return v;}
function bigint(v:unknown):string {if(typeof v!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(v)||BigInt(v)>9223372036854775807n)throw new InternalServerErrorException(err);return v;}
function oneOf(v:unknown,values:readonly string[]):string {if(typeof v!=='string'||!values.includes(v))throw new InternalServerErrorException(err);return v;}
const nullable=<T>(v:unknown,check:(v:unknown)=>T):T|null=>v===null?null:check(v);
export function mapPlanSnapshot(row:unknown):PlanSnapshot {
 const g=(k:string)=>own(row,k),id=g('id'),name=g('name'),currency=g('currency');
 if(!uuid(id)||typeof name!=='string'||[...name.trim()].length<1||[...name.trim()].length>200||/[\u0000\uD800-\uDFFF]/u.test(name)||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw new InternalServerErrorException(err);
 const freeTrial=nullable(g('free_trial'),flag),trialDays=nullable(g('trial_days'),integer);
 if(freeTrial===true?(trialDays===null||trialDays===0):trialDays!==null)throw new InternalServerErrorException(err);
 return Object.freeze({id,name,currency,revision:integer(g('revision')),monthlyMinor:bigint(g('monthly_minor')),yearlyMinor:nullable(g('yearly_minor'),bigint),halfYearlyMinor:nullable(g('half_yearly_minor'),bigint),branchLimit:nullable(g('branch_limit'),integer),memberLimit:nullable(g('member_limit'),integer),adminLimit:nullable(g('admin_limit'),integer),staffLimit:nullable(g('staff_limit'),integer),seatLimit:nullable(g('seat_limit'),integer),lockerLimit:nullable(g('locker_limit'),integer),smsCredits:nullable(g('sms_credits'),integer),whatsappCredits:nullable(g('whatsapp_credits'),integer),storageLimitBytes:nullable(g('storage_limit_bytes'),bigint),apiAccess:nullable(g('api_access'),flag),exportAccess:nullable(g('export_access'),flag),advancedReports:nullable(g('advanced_reports'),flag),freeTrial,trialDays,backupPolicy:nullable(g('backup_policy'),v=>oneOf(v,['DAILY','WEEKLY','REALTIME'])),supportLevel:nullable(g('support_level'),v=>oneOf(v,['STANDARD','PRIORITY','DEDICATED'])),tierType:nullable(g('tier_type'),v=>oneOf(v,['STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM'])),isPopular:flag(g('is_popular')),active:flag(g('active'))});
}
export interface CatalogPage {readonly afterId:string|null;readonly limit:number;}
export function page(input:unknown):CatalogPage {
 if(!input||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input))||Reflect.ownKeys(input).some(k=>k!=='afterId'&&k!=='limit'))throw new InternalServerErrorException('PLANS.PAGE.INVALID');
 const afterId=Object.hasOwn(input,'afterId')?own(input,'afterId','PLANS.PAGE.INVALID'):null,limit=Object.hasOwn(input,'limit')?own(input,'limit','PLANS.PAGE.INVALID'):100;
 if((afterId!==null&&!uuid(afterId))||typeof limit!=='number'||!Number.isInteger(limit)||limit<1||limit>100)throw new InternalServerErrorException('PLANS.PAGE.INVALID');
 return Object.freeze({afterId,limit});
}

// Internal full replacement preparation only; not a public DTO, write, or permission grant.
const draftFields = ['name','currency','monthly_minor','yearly_minor','half_yearly_minor','branch_limit','member_limit','admin_limit','staff_limit','seat_limit','locker_limit','sms_credits','whatsapp_credits','storage_limit_bytes','api_access','export_access','advanced_reports','free_trial','trial_days','backup_policy','support_level','tier_type','is_popular','active'] as const;
export function validatePlanDraft(id:unknown, revision:unknown, draft:unknown):PlanSnapshot {
 const error='PLANS.DRAFT.INVALID';
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||![Object.prototype,null].includes(Object.getPrototypeOf(draft)))throw new InternalServerErrorException(error);
 const keys=Reflect.ownKeys(draft);
 if(keys.length!==draftFields.length||keys.some(key=>typeof key!=='string'||!draftFields.some(field=>field===key)))throw new InternalServerErrorException(error);
 const row:Record<string,unknown>={id,revision};
 for(const field of draftFields)row[field]=own(draft,field,error);
 return mapPlanSnapshot(row);
}
export function preparePlanReplacement(current:PlanSnapshot,expectedRevision:unknown,draft:unknown):Readonly<{expectedRevision:number;candidate:PlanSnapshot;changedFields:readonly string[]}> {
 if(typeof expectedRevision!=='number'||!Number.isInteger(expectedRevision)||expectedRevision<0||expectedRevision!==current.revision)throw new InternalServerErrorException('PLANS.REVISION.CONFLICT');
 const candidate=validatePlanDraft(current.id,expectedRevision,draft);
 const changedFields=(Object.keys(candidate) as (keyof PlanSnapshot)[]).filter(key=>candidate[key]!==current[key]);
 if(changedFields.length&&expectedRevision===2147483647)throw new InternalServerErrorException('PLANS.REVISION.EXHAUSTED');
 return Object.freeze({expectedRevision,candidate,changedFields:Object.freeze(changedFields)});
}
