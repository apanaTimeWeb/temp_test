// RESPONSIBILITY: Bind persisted invoice basis to a non-binding pre-tax quote; no redemption or billing write.
// FLOW: controller/service callers -> SuperadminPlansPromotionsInvoiceQuoteService -> InvoiceBasisPort | SuperadminPlansPromotionsQuoteService | DraftQuoteAuthority

import { InternalServerErrorException } from '@nestjs/common';

import {uuid} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

import type {PromotionQuote} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-discount-quote.domain.js';
import type {WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';
import type {SuperadminPlansPromotionsQuoteService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-quote.service.js';

export interface DraftQuoteTarget {readonly libraryId:string;readonly invoiceId:string;readonly invoiceRevision:number;readonly promotionId:string;readonly promotionRevision:number}
export interface InvoiceBasisPort {lockDraftBasis(tx:WriteTransaction,invoiceId:string,libraryId:string,revision:number):Promise<Readonly<{invoiceId:string;libraryId:string;subscriptionId:string;revision:number;subtotalMinor:string;currency:string}>>}
export interface DraftQuoteAuthority {authorize(tx:WriteTransaction,target:Readonly<DraftQuoteTarget>):Promise<boolean>}
export interface InvoicePromotionPreview {readonly invoiceId:string;readonly libraryId:string;readonly invoiceRevision:number;readonly subscriptionId:string;readonly quote:Readonly<PromotionQuote>;readonly taxNotCalculated:true;readonly consumptionReserved:false}
/**
 * superadmin-plans-promotions-invoice-quote.service implementation.
 */
export class SuperadminPlansPromotionsInvoiceQuoteService {
 constructor(private readonly basis:InvoiceBasisPort,private readonly quote:Pick<SuperadminPlansPromotionsQuoteService,'prepare'>,private readonly authority:DraftQuoteAuthority){}
 async prepare(tx:WriteTransaction,input:DraftQuoteTarget):Promise<Readonly<InvoicePromotionPreview>>{
  const active=():void=>{if(tx.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('PROMOTIONS.QUOTE.TRANSACTION_REQUIRED');};active();
  const target=Object.freeze({libraryId:input.libraryId,invoiceId:input.invoiceId,invoiceRevision:input.invoiceRevision,promotionId:input.promotionId,promotionRevision:input.promotionRevision});
  if(![target.libraryId,target.invoiceId,target.promotionId].every(uuid)||![target.invoiceRevision,target.promotionRevision].every(n=>Number.isInteger(n)&&n>=0&&n<=2147483647))throw new InternalServerErrorException('PROMOTIONS.QUOTE.INVALID');
  const authorize=async():Promise<void>=>{active();if(await this.authority.authorize(tx,target)!==true)throw new InternalServerErrorException('PROMOTIONS.QUOTE.FORBIDDEN');active();};await authorize();
  // Consistent order: invoice header/lines, then promotion. Future financial writers must share this order.
  const b=await this.basis.lockDraftBasis(tx,target.invoiceId,target.libraryId,target.invoiceRevision);active();
  if(b.invoiceId!==target.invoiceId||b.libraryId!==target.libraryId||b.revision!==target.invoiceRevision||!uuid(b.subscriptionId))throw new InternalServerErrorException('PROMOTIONS.QUOTE.BASIS_MISMATCH');
  const quote=await this.quote.prepare(tx,target.promotionId,target.promotionRevision,{subtotalMinor:b.subtotalMinor,currency:b.currency});active();
  if(quote.promotionId!==target.promotionId||quote.revision!==target.promotionRevision||quote.subtotalMinor!==b.subtotalMinor||quote.currency!==b.currency||quote.nonBinding!==true)throw new InternalServerErrorException('PROMOTIONS.QUOTE.BASIS_MISMATCH');
  await authorize();return Object.freeze({invoiceId:b.invoiceId,libraryId:b.libraryId,invoiceRevision:b.revision,subscriptionId:b.subscriptionId,quote,taxNotCalculated:true,consumptionReserved:false});
 }
}
