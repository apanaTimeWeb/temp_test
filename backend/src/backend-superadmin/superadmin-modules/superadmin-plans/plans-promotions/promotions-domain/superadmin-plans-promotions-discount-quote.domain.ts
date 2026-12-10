// RESPONSIBILITY: Exact non-binding promotion quote; never consumes a use or modifies an invoice.
// FLOW: SuperadminPlansPromotionsInvoiceQuoteService | SuperadminPlansPromotionsQuoteEvidenceRepository | SuperadminPlansPromotionsQuoteService -> superadmin-plans-promotions-discount-quote.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

import {mapPromotion,uuid,type PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

const max=9223372036854775807n;
const invalid='PROMOTIONS.QUOTE.INVALID';
export interface QuoteInput {readonly subtotalMinor:string;readonly currency:string}
export interface QuoteEvidence {readonly usedCount:string;readonly evaluatedAt:Date}
export interface PromotionQuote {readonly promotionId:string;readonly revision:number;readonly currency:string;readonly subtotalMinor:string;readonly discountMinor:string;readonly payableMinor:string;readonly evaluatedAt:string;readonly nonBinding:true}
function uint(value:unknown,upper:bigint=max):bigint {if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(value)||BigInt(value)>upper)throw new InternalServerErrorException(invalid);return BigInt(value);}
function utc(value:unknown):number {if(!(value instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(value)))throw new InternalServerErrorException(invalid);return Date.prototype.getTime.call(value);}
export function calculatePromotionQuote(p:PromotionSnapshot,input:QuoteInput,evidence:QuoteEvidence):Readonly<PromotionQuote>{
 // Reuse the canonical stored-row validator; caller cannot introduce inconsistent FIXED/PERCENT fields.
 if(!p||!input||!evidence||!uuid(p.id))throw new InternalServerErrorException(invalid);
 const normalized=mapPromotion({id:p.id,revision:p.revision,code:p.code,description:p.description,active:p.active,discount_kind:p.discountKind,discount_amount_minor:p.discountAmountMinor,currency:p.currency,discount_percent:p.discountPercent,expires_at:p.expiresAt===null?null:new Date(p.expiresAt),max_uses:p.maxUses});
 if(normalized.expiresAt!==p.expiresAt)throw new InternalServerErrorException(invalid);
 const subtotal=uint(input.subtotalMinor),used=uint(evidence.usedCount),now=utc(evidence.evaluatedAt);
 if(typeof input.currency!=='string'||!/^[A-Z]{3}$/.test(input.currency))throw new InternalServerErrorException(invalid);
 if(!normalized.active)throw new InternalServerErrorException('PROMOTIONS.QUOTE.INACTIVE');
 if(normalized.expiresAt!==null&&Date.parse(normalized.expiresAt)<=now)throw new InternalServerErrorException('PROMOTIONS.QUOTE.EXPIRED');
 if(normalized.maxUses!==null&&used>=BigInt(normalized.maxUses))throw new InternalServerErrorException('PROMOTIONS.QUOTE.LIMIT_REACHED');
 let discount:bigint;
 if(normalized.discountKind==='FIXED'){
  if(normalized.currency!==input.currency)throw new InternalServerErrorException('PROMOTIONS.QUOTE.CURRENCY_MISMATCH');
  discount=uint(normalized.discountAmountMinor);
 }else{
  // Percent scale 4: 100.0000 = 1,000,000. Round half-up to whole minor units once.
  const scale=BigInt(normalized.discountPercent!.replace('.',''));
  discount=(subtotal*scale+500000n)/1000000n;
 }
 if(discount>subtotal)discount=subtotal;
 return Object.freeze({promotionId:normalized.id,revision:normalized.revision,currency:input.currency,subtotalMinor:String(subtotal),discountMinor:String(discount),payableMinor:String(subtotal-discount),evaluatedAt:new Date(now).toISOString(),nonBinding:true});
}
