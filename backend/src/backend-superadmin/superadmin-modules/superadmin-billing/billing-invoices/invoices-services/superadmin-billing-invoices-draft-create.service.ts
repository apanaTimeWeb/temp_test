// RESPONSIBILITY: Internal draft command; authorization and idempotency precede owner-local persistence.
// FLOW: controller/service callers -> SuperadminBillingInvoicesDraftCreateService -> DraftAuthorization | RetryPort | SuperadminBillingInvoicesWriteRepository

import {createHash} from 'node:crypto';

import {snapshotInvoiceDraft,type InvoiceDraft} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-invoice.domain.js';
import {SuperadminBillingInvoicesDraftPersistenceError,type DraftAuthorization,type DraftReceipt} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-draft-persistence.domain.js';
import {SuperadminBillingInvoicesWriteRepository} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.js';

import type {EntityManager} from 'typeorm';

interface RetryPort {
 run(identity:{actorId:string;scopeKey:string;operation:string;key:string;fingerprint:string},work:(manager:EntityManager)=>Promise<DraftReceipt>):Promise<DraftReceipt>;
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
 * superadmin-billing-invoices-draft-create.service implementation.
 */
export class SuperadminBillingInvoicesDraftCreateService {
 constructor(private readonly auth:DraftAuthorization,private readonly retry:RetryPort,private readonly repository:SuperadminBillingInvoicesWriteRepository){}
 async create(libraryId:string,subscriptionId:string|null,key:string,input:InvoiceDraft):Promise<DraftReceipt>{
  if(typeof libraryId!=='string'||!uuid.test(libraryId)||typeof key!=='string'||!v4.test(key)||(subscriptionId!==null&&(typeof subscriptionId!=='string'||!uuid.test(subscriptionId))))throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.INPUT_INVALID');
  // Snapshot before authorization: a caller must not change the intended draft while awaiting the host.
  const draft=snapshotInvoiceDraft(input);
  const scope=await this.auth.authorize(libraryId,'CREATE_DRAFT');
  const actorId=scope?.actorId;
  if(typeof actorId!=='string'||!uuid.test(actorId)||scope.libraryId!==libraryId)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.FORBIDDEN');
  if(await this.auth.supportsCurrency(draft.currency)!==true)throw new SuperadminBillingInvoicesDraftPersistenceError('BILLING.DRAFT.CURRENCY_UNSUPPORTED');
  const fingerprint=createHash('sha256').update(JSON.stringify({libraryId,subscriptionId,draft})).digest('hex');
  return this.retry.run({actorId,scopeKey:libraryId,operation:'billing.invoice.draft.create',key,fingerprint},manager=>this.repository.insert(manager,libraryId,subscriptionId,draft));
 }
}
