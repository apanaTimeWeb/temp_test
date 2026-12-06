// RESPONSIBILITY: Validate registered promotion metadata, without redemption or discount authority.
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const invalid='PROMOTIONS.SNAPSHOT.INVALID';
export function own(v:unknown,k:string,error=invalid):unknown {const d=v&&typeof v==='object'&&!Array.isArray(v)?Object.getOwnPropertyDescriptor(v,k):undefined;if(!d||!('value' in d))throw Error(error);return d.value;}
function integer(v:unknown):number {if(typeof v!=='number'||!Number.isInteger(v)||v<0||v>2147483647)throw Error(invalid);return v;}
function money(v:unknown):string {if(typeof v!=='string'||!/^[1-9][0-9]{0,18}$/.test(v)||BigInt(v)>9223372036854775807n)throw Error(invalid);return v;}
function percentage(v:unknown):string {if(typeof v!=='string'||!/^(?:0|[1-9][0-9]{0,2})\.[0-9]{4}$/.test(v))throw Error(invalid);const n=BigInt(v.replace('.',''));if(n<1n||n>1000000n)throw Error(invalid);return v;}
function instant(v:unknown):string|null {if(v===null)return null;if(!(v instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(v)))throw Error(invalid);return Date.prototype.toISOString.call(v);}
export interface PromotionSnapshot {readonly id:string;readonly code:string;readonly description:string|null;readonly active:boolean;readonly discountKind:'FIXED'|'PERCENT';readonly discountAmountMinor:string|null;readonly currency:string|null;readonly discountPercent:string|null;readonly expiresAt:string|null;readonly maxUses:number|null;readonly revision:number;}
export function mapPromotion(row:unknown):PromotionSnapshot {
 const g=(k:string)=>own(row,k),id=g('id'),code=g('code'),description=g('description'),active=g('active'),kind=g('discount_kind'),amount=g('discount_amount_minor'),currency=g('currency'),percent=g('discount_percent'),max=g('max_uses');
 if(!uuid(id)||typeof code!=='string'||!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)||(description!==null&&(typeof description!=='string'||/[\u0000\uD800-\uDFFF]/u.test(description)))||typeof active!=='boolean')throw Error(invalid);
 let discountAmountMinor:string|null=null,discountPercent:string|null=null,discountCurrency:string|null=null;
 if(kind==='FIXED'){if(percent!==null||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw Error(invalid);discountAmountMinor=money(amount);discountCurrency=currency;}
 else if(kind==='PERCENT'){if(amount!==null||currency!==null)throw Error(invalid);discountPercent=percentage(percent);}else throw Error(invalid);
 return Object.freeze({id,code,description,active,discountKind:kind,discountAmountMinor,currency:discountCurrency,discountPercent,expiresAt:instant(g('expires_at')),maxUses:max===null?null:integer(max),revision:integer(g('revision'))});
}
export function page(v:unknown):Readonly<{afterId:string|null;limit:number}>{const err='PROMOTIONS.PAGE.INVALID';if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Reflect.ownKeys(v).some(k=>k!=='afterId'&&k!=='limit'))throw Error(err);const afterId=Object.hasOwn(v,'afterId')?own(v,'afterId',err):null,limit=Object.hasOwn(v,'limit')?own(v,'limit',err):100;if((afterId!==null&&!uuid(afterId))||typeof limit!=='number'||!Number.isInteger(limit)||limit<1||limit>100)throw Error(err);return Object.freeze({afterId,limit});}
