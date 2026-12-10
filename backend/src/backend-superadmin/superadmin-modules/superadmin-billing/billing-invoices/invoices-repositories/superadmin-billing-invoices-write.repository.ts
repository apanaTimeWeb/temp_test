// RESPONSIBILITY: Persist validated draft header+lines inside host-owned idempotent transaction; no issuance.
// FLOW: SuperadminBillingInvoicesDraftCreateService -> SuperadminBillingInvoicesWriteRepository -> PostgreSQL (libraries, superadmin_saas_subscriptions, superadmin_billing_invoices, superadmin_billing_invoice_items)

import {randomUUID} from 'node:crypto';

import {snapshotInvoiceDraft,type InvoiceDraft} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-invoice.domain.js';
import {SuperadminBillingInvoicesDraftPersistenceError,type DraftReceipt} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-draft-persistence.domain.js';

import type {EntityManager} from 'typeorm';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
 * superadmin-billing-invoices-write.repository implementation.
 */
export class SuperadminBillingInvoicesWriteRepository {
 async insert(manager:EntityManager,libraryId:string,subscriptionId:string|null,input:InvoiceDraft):Promise<DraftReceipt>{
  if(manager.queryRunner?.isTransactionActive!==true||typeof libraryId!=='string'||!uuid.test(libraryId)||(subscriptionId!==null&&(typeof subscriptionId!=='string'||!uuid.test(subscriptionId))))throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.SCOPE_INVALID');
  const draft=snapshotInvoiceDraft(input);
  // Shared tenant identity is read-only here; lock prevents concurrent retirement while writing the draft.
  const library=await manager.query('SELECT id FROM public.libraries WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[libraryId]);
  if(!Array.isArray(library)||library.length!==1||library[0]?.id!==libraryId)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.LIBRARY_UNAVAILABLE');
  if(subscriptionId!==null){
   const subscription=await manager.query('SELECT id FROM public.superadmin_saas_subscriptions WHERE id=$1 AND library_id=$2 AND deleted_at IS NULL FOR SHARE',[subscriptionId,libraryId]);
   if(!Array.isArray(subscription)||subscription.length!==1||subscription[0]?.id!==subscriptionId)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.SUBSCRIPTION_UNAVAILABLE');
  }
  const id=randomUUID();
  await manager.query('INSERT INTO public.superadmin_billing_invoices(id,library_id,subscription_id,currency,subtotal_minor,discount_minor,tax_minor,amount_minor,cgst_minor,sgst_minor,igst_minor,revision) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0)',[id,libraryId,subscriptionId,draft.currency,draft.subtotalMinor,draft.discountMinor,draft.taxMinor,draft.amountMinor,draft.cgstMinor,draft.sgstMinor,draft.igstMinor]);
  for(const line of draft.lines)await manager.query('INSERT INTO public.superadmin_billing_invoice_items(id,invoice_id,library_id,description,quantity,unit_rate_minor,line_amount_minor,currency) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',[randomUUID(),id,libraryId,line.description,line.quantity,line.unitRateMinor,line.lineAmountMinor,line.currency]);
  const sums=await manager.query('SELECT count(*)::int AS count,COALESCE(sum(line_amount_minor),0)::text AS total FROM public.superadmin_billing_invoice_items WHERE invoice_id=$1 AND library_id=$2 AND currency=$3 AND deleted_at IS NULL',[id,libraryId,draft.currency]);
  if(!Array.isArray(sums)||sums.length!==1||sums[0]?.count!==draft.lines.length||sums[0].total!==draft.subtotalMinor)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.AGGREGATE_MISMATCH');
  return {id,revision:0};
 }
}
