// RESPONSIBILITY: Exact owner-local metadata wire mapping; no derived usage or billing fields.
// FLOW: SuperadminPlansPromotionsActivationService | SuperadminPlansPromotionsHttpBoundary -> superadmin-plans-promotions-transport.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

import {own,uuid,validatePromotionDraft,type PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

const fields=[["code","code"],["description","description"],["active","active"],["discountKind","discount_kind"],["discountAmountMinor","discount_amount_minor"],["currency","currency"],["discountPercent","discount_percent"],["expiresAt","expires_at"],["maxUses","max_uses"]] as const;
const error='PROMOTIONS.TRANSPORT.INVALID';
const validationId='00000000-0000-4000-8000-000000000000';
function exact(value:unknown,keys:readonly string[]):void {
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw new InternalServerErrorException(error);
 const actual=Reflect.ownKeys(value);
 if(actual.length!==keys.length||actual.some(k=>typeof k!=='string'||!keys.includes(k)))throw new InternalServerErrorException(error);
}
function parseInstant(value:unknown):Date|null {
 if(value===null)return null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))throw new InternalServerErrorException(error);
 const parsed=new Date(value);if(!Number.isFinite(parsed.getTime())||parsed.toISOString()!==value)throw new InternalServerErrorException(error);
 return parsed;
}
export function parsePromotionWireDraft(input:unknown):Readonly<{draft:Readonly<Record<string,unknown>>;candidate:Readonly<Omit<PromotionSnapshot,'id'|'revision'>>}>{
 exact(input,fields.map(f=>f[0]));
 const draft:Record<string,unknown>={};
 for(const [wire,column] of fields){const value=own(input,wire,error);draft[column]=wire==='expiresAt'?parseInstant(value):value;}
 let validated:PromotionSnapshot;try{validated=validatePromotionDraft(validationId,0,draft);}catch{throw new InternalServerErrorException(error);}
 const {id:_id,revision:_revision,...candidate}=validated;
 return Object.freeze({draft:Object.freeze(draft),candidate:Object.freeze(candidate)});
}
export function parsePromotionIfMatch(value:unknown):number {
 if(typeof value!=='string'||!/^"(?:0|[1-9][0-9]{0,9})"$/.test(value))throw new InternalServerErrorException(error);
 const revision=Number(value.slice(1,-1));if(!Number.isInteger(revision)||revision<0||revision>=2147483647)throw new InternalServerErrorException(error);
 return revision;
}
export function matchesPromotionWireSnapshot(value:unknown,candidate:Readonly<Omit<PromotionSnapshot,'id'|'revision'>>,id:string|null,revision:number):boolean {
 try {
  exact(value,['id','revision',...fields.map(f=>f[0])]);
  const actualId=own(value,'id',error);
  if(!uuid(actualId)||(id!==null&&actualId!==id)||own(value,'revision',error)!==revision)return false;
  const draft:Record<string,unknown>={};
  for(const [wire] of fields)draft[wire]=own(value,wire,error);
  const normalized=parsePromotionWireDraft(draft).candidate;
  return fields.every(([wire])=>normalized[wire]===candidate[wire]);
 }catch{return false;}
}
