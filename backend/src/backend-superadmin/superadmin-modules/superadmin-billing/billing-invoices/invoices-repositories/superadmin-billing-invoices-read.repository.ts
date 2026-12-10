// RESPONSIBILITY: Owner-local draft read; no direct sibling repository imports or public API.
// FLOW: services -> SuperadminBillingInvoicesReadRepository -> PostgreSQL

import {IsNull} from 'typeorm';

import {SuperadminBillingInvoicesDraftPersistenceError,type DraftAuthorization,type DraftRecord} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-draft-persistence.domain.js';
import {SuperadminBillingInvoicesInvoiceMapper} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-invoice.mapper.js';
import {SuperadminBillingInvoicesInvoiceEntity} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice.entity.js';
import {SuperadminBillingInvoicesInvoiceLineItemEntity} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice-line-item.entity.js';

import type {DataSource} from 'typeorm';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
 * superadmin-billing-invoices-read.repository implementation.
 */
export class SuperadminBillingInvoicesReadRepository {
 constructor(private readonly source:DataSource,private readonly masterDatabase:string,private readonly auth:DraftAuthorization){}
 async findDraft(libraryId:string,id:string):Promise<DraftRecord|null>{
  if(!uuid.test(libraryId)||!uuid.test(id))throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.INPUT_INVALID');
  const scope=await this.auth.authorize(libraryId,'READ_DRAFT');
  if(!scope||!uuid.test(scope.actorId)||scope.libraryId!==libraryId)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.FORBIDDEN');
  return this.source.transaction('REPEATABLE READ',async manager=>{
   const db=await manager.query('SELECT current_database() AS name');
   if(db[0]?.name!==this.masterDatabase||this.source.options.type!=='postgres')throw new SuperadminBillingInvoicesDraftPersistenceError('DATABASE.SOURCE.IDENTITY_MISMATCH');
   const invoice=await manager.getRepository(SuperadminBillingInvoicesInvoiceEntity).findOne({where:{id,libraryId,deletedAt:IsNull(),invoiceNumber:IsNull(),issuedAt:IsNull(),paymentStatus:IsNull()}});
   if(!invoice)return null;
   const lines=await manager.getRepository(SuperadminBillingInvoicesInvoiceLineItemEntity).find({where:{invoiceId:id,libraryId,currency:invoice.currency,deletedAt:IsNull()},order:{id:'ASC'}});
   return {id,libraryId,subscriptionId:invoice.subscriptionId,revision:invoice.revision,draft:SuperadminBillingInvoicesInvoiceMapper.toDomain(invoice,lines)};
  });
 }
}
