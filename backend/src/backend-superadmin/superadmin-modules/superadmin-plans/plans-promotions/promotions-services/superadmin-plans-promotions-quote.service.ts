// RESPONSIBILITY: Internal advisory quote composition only. No route, consumption, billing or write authorization.
// FLOW: SuperadminPlansPromotionsInvoiceQuoteService -> SuperadminPlansPromotionsQuoteService -> SuperadminPlansPromotionsQuoteEvidenceRepository

import { InternalServerErrorException } from '@nestjs/common';

import {calculatePromotionQuote,type QuoteInput,type PromotionQuote} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-discount-quote.domain.js';

import type {SuperadminPlansPromotionsQuoteEvidenceRepository} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-quote-evidence.repository.js';
import type {WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';

/**
 * superadmin-plans-promotions-quote.service implementation.
 */
export class SuperadminPlansPromotionsQuoteService {
 constructor(private readonly repository:Pick<SuperadminPlansPromotionsQuoteEvidenceRepository,'lockAndRead'>){}
 // Trusted billing owner must provide the actual pre-tax eligible subtotal and currency; never accept a public client quote as authority.
 async prepare(tx:WriteTransaction,id:unknown,revision:unknown,input:QuoteInput):Promise<Readonly<PromotionQuote>>{
  if(tx.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('PROMOTIONS.QUOTE.TRANSACTION_REQUIRED');
  const draft=Object.freeze({subtotalMinor:input.subtotalMinor,currency:input.currency});
  const {promotion,evidence}=await this.repository.lockAndRead(tx,id,revision);
  if(tx.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('PROMOTIONS.QUOTE.TRANSACTION_REQUIRED');
  return calculatePromotionQuote(promotion,draft,evidence);
 }
}
