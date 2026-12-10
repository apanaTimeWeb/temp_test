// RESPONSIBILITY: Internal draft-only ports. These are not public API or authenticated host claims.
// FLOW: SuperadminBillingInvoicesDraftCreateService | SuperadminBillingInvoicesReadRepository | SuperadminBillingInvoicesWriteRepository -> SuperadminBillingInvoicesDraftPersistenceError

import type {InvoiceDraft} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-invoice.domain.js';

export interface DraftScope { readonly actorId:string; readonly libraryId:string }
export interface DraftAuthorization {
  // Host MUST verify signed principal, permission, and explicit library access; never derive from request headers.
  authorize(libraryId:string,operation:'READ_DRAFT'|'CREATE_DRAFT'):Promise<DraftScope>;
  supportsCurrency(currency:string):Promise<boolean>;
}
export interface DraftIdentity { readonly id:string; readonly libraryId:string; readonly subscriptionId:string|null }
export interface DraftReceipt { readonly id:string; readonly revision:number }
export interface DraftRecord extends DraftIdentity { readonly revision:number; readonly draft:InvoiceDraft }
export class SuperadminBillingInvoicesDraftPersistenceError extends Error {
  constructor(readonly code:string) {super(code);this.name='SuperadminBillingInvoicesDraftPersistenceError';}
}
