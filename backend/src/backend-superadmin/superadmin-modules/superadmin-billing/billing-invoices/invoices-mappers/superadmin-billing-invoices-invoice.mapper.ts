// RESPONSIBILITY: Owner-local persistence/domain mapping; never expose ORM relation or payment data.
// FLOW: SuperadminBillingInvoicesReadRepository -> SuperadminBillingInvoicesInvoiceMapper -> mapped output

import { SuperadminBillingInvoicesInvoiceEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice.entity.js';
import { SuperadminBillingInvoicesInvoiceLineItemEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice-line-item.entity.js';
import { validateInvoiceDraft, SuperadminBillingInvoicesDraftValidationError, type InvoiceDraft } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-invoice.domain.js';

export class SuperadminBillingInvoicesInvoiceMapper {
  static toDomain(invoice:SuperadminBillingInvoicesInvoiceEntity,items:readonly SuperadminBillingInvoicesInvoiceLineItemEntity[]):InvoiceDraft {
    if(invoice.deletedAt!==null||invoice.invoiceNumber!==null||invoice.issuedAt!==null||invoice.paymentStatus!==null)throw new SuperadminBillingInvoicesDraftValidationError('draftState');
    for(const item of items)if(item.deletedAt!==null||item.invoiceId!==invoice.id||item.libraryId!==invoice.libraryId||item.currency!==invoice.currency)throw new SuperadminBillingInvoicesDraftValidationError('itemScope');
    const d:InvoiceDraft={currency:invoice.currency,subtotalMinor:invoice.subtotalMinor,discountMinor:invoice.discountMinor,taxMinor:invoice.taxMinor,amountMinor:invoice.amountMinor,cgstMinor:invoice.cgstMinor,sgstMinor:invoice.sgstMinor,igstMinor:invoice.igstMinor,lines:items.map(i=>({description:i.description,quantity:i.quantity,unitRateMinor:i.unitRateMinor,lineAmountMinor:i.lineAmountMinor,currency:i.currency}))};
    validateInvoiceDraft(d);return d;
  }
  static toEntity(d:InvoiceDraft,identity:{id:string;libraryId:string;subscriptionId:string|null},lineIds:readonly string[]) {
    validateInvoiceDraft(d);
    if(lineIds.length!==d.lines.length||new Set(lineIds).size!==lineIds.length)throw new SuperadminBillingInvoicesDraftValidationError('lineIds');
    const invoice=Object.assign(new SuperadminBillingInvoicesInvoiceEntity(),{...identity,invoiceNumber:null,issuedAt:null,paymentStatus:null,dueDate:null,currency:d.currency,subtotalMinor:d.subtotalMinor,discountMinor:d.discountMinor,taxMinor:d.taxMinor,amountMinor:d.amountMinor,cgstMinor:d.cgstMinor,sgstMinor:d.sgstMinor,igstMinor:d.igstMinor,billingName:null,billingAddress:null,taxRegistrationNumber:null,contactEmail:null,contactPhone:null,revision:0,deletedAt:null});
    const items=d.lines.map((l,i)=>Object.assign(new SuperadminBillingInvoicesInvoiceLineItemEntity(),{id:lineIds[i],invoiceId:identity.id,libraryId:identity.libraryId,description:l.description,quantity:l.quantity,unitRateMinor:l.unitRateMinor,lineAmountMinor:l.lineAmountMinor,currency:l.currency,sacCode:null,deletedAt:null}));
    return {invoice,items};
  }
}
