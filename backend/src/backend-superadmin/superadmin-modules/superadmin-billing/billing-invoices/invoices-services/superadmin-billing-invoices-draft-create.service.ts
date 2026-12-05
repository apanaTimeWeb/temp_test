// RESPONSIBILITY: Internal draft command; authorization and idempotency precede owner-local persistence.
import {createHash} from 'node:crypto';
import type {EntityManager} from 'typeorm';
import {validateInvoiceDraft,type InvoiceDraft} from '../invoices-domain/superadmin-billing-invoices-invoice.domain.js';
import {SuperadminBillingInvoicesDraftPersistenceError,type DraftAuthorization,type DraftReceipt} from '../invoices-domain/superadmin-billing-invoices-draft-persistence.domain.js';
import {SuperadminBillingInvoicesWriteRepository} from '../invoices-repositories/superadmin-billing-invoices-write.repository.js';
interface RetryPort {
 run(identity:{actorId:string;scopeKey:string;operation:string;key:string;fingerprint:string},work:(manager:EntityManager)=>Promise<DraftReceipt>):Promise<DraftReceipt>;
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export class SuperadminBillingInvoicesDraftCreateService {
 constructor(private readonly auth:DraftAuthorization,private readonly retry:RetryPort,private readonly repository:SuperadminBillingInvoicesWriteRepository){}
 async create(libraryId:string,subscriptionId:string|null,key:string,input:InvoiceDraft):Promise<DraftReceipt>{
  if(!uuid.test(libraryId)||!v4.test(key)||(subscriptionId!==null&&!uuid.test(subscriptionId)))throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.INPUT_INVALID');
  const scope=await this.auth.authorize(libraryId,'CREATE_DRAFT');
  if(!scope||!uuid.test(scope.actorId)||scope.libraryId!==libraryId)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.FORBIDDEN');
  // Bound internal work; no extra request fields (including payment status) cross the persistence boundary.
  if(!input||!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>100)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.INPUT_INVALID');
  const draft:InvoiceDraft={currency:input.currency,subtotalMinor:input.subtotalMinor,discountMinor:input.discountMinor,taxMinor:input.taxMinor,amountMinor:input.amountMinor,cgstMinor:input.cgstMinor,sgstMinor:input.sgstMinor,igstMinor:input.igstMinor,lines:input.lines.map(l=>({description:l.description,quantity:l.quantity,unitRateMinor:l.unitRateMinor,lineAmountMinor:l.lineAmountMinor,currency:l.currency}))};
  validateInvoiceDraft(draft);
  if(!await this.auth.supportsCurrency(draft.currency))throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.CURRENCY_UNSUPPORTED');
  const fingerprint=createHash('sha256').update(JSON.stringify({libraryId,subscriptionId,draft})).digest('hex');
  return this.retry.run({actorId:scope.actorId,scopeKey:libraryId,operation:'billing.invoice.draft.create',key,fingerprint},manager=>this.repository.insert(manager,libraryId,subscriptionId,draft));
 }
}
