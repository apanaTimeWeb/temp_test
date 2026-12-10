// RESPONSIBILITY: Validate registered promotion metadata, without redemption or discount authority.
// FLOW: SuperadminPlansPromotionsActivationService | SuperadminPlansPromotionsHttpBoundary | SuperadminPlansPromotionsInvoiceQuoteService | SuperadminPlansPromotionsPromotionListQueryService | +10 more -> superadmin-plans-promotions-snapshot.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const invalid='PROMOTIONS.SNAPSHOT.INVALID';
export function own(v:unknown,k:string,error=invalid):unknown {const d=v&&typeof v==='object'&&!Array.isArray(v)?Object.getOwnPropertyDescriptor(v,k):undefined;if(!d||!('value' in d))throw new InternalServerErrorException(error);return d.value;}
function integer(v:unknown):number {if(typeof v!=='number'||!Number.isInteger(v)||v<0||v>2147483647)throw new InternalServerErrorException(invalid);return v;}
function money(v:unknown):string {if(typeof v!=='string'||!/^[1-9][0-9]{0,18}$/.test(v)||BigInt(v)>9223372036854775807n)throw new InternalServerErrorException(invalid);return v;}
function percentage(v:unknown):string {if(typeof v!=='string'||!/^(?:0|[1-9][0-9]{0,2})\.[0-9]{4}$/.test(v))throw new InternalServerErrorException(invalid);const n=BigInt(v.replace('.',''));if(n<1n||n>1000000n)throw new InternalServerErrorException(invalid);return v;}
function instant(v:unknown):string|null {if(v===null)return null;if(!(v instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(v)))throw new InternalServerErrorException(invalid);return Date.prototype.toISOString.call(v);}
export interface PromotionSnapshot {readonly id:string;readonly code:string;readonly description:string|null;readonly active:boolean;readonly discountKind:'FIXED'|'PERCENT';readonly discountAmountMinor:string|null;readonly currency:string|null;readonly discountPercent:string|null;readonly expiresAt:string|null;readonly maxUses:number|null;readonly revision:number;}
export function mapPromotion(row:unknown):PromotionSnapshot {
 const g=(k:string)=>own(row,k),id=g('id'),code=g('code'),description=g('description'),active=g('active'),kind=g('discount_kind'),amount=g('discount_amount_minor'),currency=g('currency'),percent=g('discount_percent'),max=g('max_uses');
 if(!uuid(id)||typeof code!=='string'||!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)||(description!==null&&(typeof description!=='string'||/[\u0000\uD800-\uDFFF]/u.test(description)))||typeof active!=='boolean')throw new InternalServerErrorException(invalid);
 let discountAmountMinor:string|null=null,discountPercent:string|null=null,discountCurrency:string|null=null;
 if(kind==='FIXED'){if(percent!==null||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw new InternalServerErrorException(invalid);discountAmountMinor=money(amount);discountCurrency=currency;}
 else if(kind==='PERCENT'){if(amount!==null||currency!==null)throw new InternalServerErrorException(invalid);discountPercent=percentage(percent);}else throw new InternalServerErrorException(invalid);
 return Object.freeze({id,code,description,active,discountKind:kind,discountAmountMinor,currency:discountCurrency,discountPercent,expiresAt:instant(g('expires_at')),maxUses:max===null?null:integer(max),revision:integer(g('revision'))});
}
export function page(v:unknown):Readonly<{afterId:string|null;limit:number}>{const err='PROMOTIONS.PAGE.INVALID';if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Reflect.ownKeys(v).some(k=>k!=='afterId'&&k!=='limit'))throw new InternalServerErrorException(err);const afterId=Object.hasOwn(v,'afterId')?own(v,'afterId',err):null,limit=Object.hasOwn(v,'limit')?own(v,'limit',err):100;if((afterId!==null&&!uuid(afterId))||typeof limit!=='number'||!Number.isInteger(limit)||limit<1||limit>100)throw new InternalServerErrorException(err);return Object.freeze({afterId,limit});}

// Internal full replacement preparation only; not a public DTO, write, or permission grant.
const draftFields = ['code','description','active','discount_kind','discount_amount_minor','currency','discount_percent','expires_at','max_uses'] as const;
export function validatePromotionDraft(id:unknown, revision:unknown, draft:unknown):PromotionSnapshot {
 const error='PROMOTIONS.DRAFT.INVALID';
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||![Object.prototype,null].includes(Object.getPrototypeOf(draft)))throw new InternalServerErrorException(error);
 const keys=Reflect.ownKeys(draft);
 if(keys.length!==draftFields.length||keys.some(key=>typeof key!=='string'||!draftFields.some(field=>field===key)))throw new InternalServerErrorException(error);
 const row:Record<string,unknown>={id,revision};
 for(const field of draftFields)row[field]=own(draft,field,error);
 return mapPromotion(row);
}
export function preparePromotionReplacement(current:PromotionSnapshot,expectedRevision:unknown,draft:unknown):Readonly<{expectedRevision:number;candidate:PromotionSnapshot;changedFields:readonly string[]}> {
 if(typeof expectedRevision!=='number'||!Number.isInteger(expectedRevision)||expectedRevision<0||expectedRevision!==current.revision)throw new InternalServerErrorException('PROMOTIONS.REVISION.CONFLICT');
 const candidate=validatePromotionDraft(current.id,expectedRevision,draft);
 const changedFields=(Object.keys(candidate) as (keyof PromotionSnapshot)[]).filter(key=>candidate[key]!==current[key]);
 if(changedFields.length&&expectedRevision===2147483647)throw new InternalServerErrorException('PROMOTIONS.REVISION.EXHAUSTED');
 return Object.freeze({expectedRevision,candidate,changedFields:Object.freeze(changedFields)});
}
