// RESPONSIBILITY: Owner-local persisted draft evidence for advisory promotion quotes. No posting or eligibility grant.
// FLOW: services -> SuperadminBillingInvoicesPromotionBasisRepository -> PostgreSQL (superadmin_billing_invoices, superadmin_billing_invoice_items)

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

export interface DraftBasisTransaction {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,parameters?:unknown[]):Promise<unknown>}
export interface InvoicePromotionBasis {readonly invoiceId:string;readonly libraryId:string;readonly subscriptionId:string;readonly revision:number;readonly subtotalMinor:string;readonly currency:string}
const max=9223372036854775807n;
const minor=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=max;
/**
 * superadmin-billing-invoices-promotion-basis.repository implementation.
 */
export class SuperadminBillingInvoicesPromotionBasisRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'BILLING.QUOTE.DATABASE_INVALID');}
 async lockDraftBasis(tx:DraftBasisTransaction,invoiceId:string,libraryId:string,revision:number):Promise<Readonly<InvoicePromotionBasis>>{
  const active=():void=>invariant(tx.queryRunner?.isTransactionActive===true,'BILLING.QUOTE.TRANSACTION_REQUIRED');active();
  invariant(uuid(invoiceId)&&uuid(libraryId)&&Number.isInteger(revision)&&revision>=0&&revision<=2147483647,'BILLING.QUOTE.INPUT_INVALID');
  const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");active();
  invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.masterDatabase&&db[0]?.read_only==='off'&&db[0]?.isolation==='read committed','BILLING.QUOTE.DATABASE_MISMATCH');
  // Lock the draft header before lines. Never accept a caller-supplied subtotal, prior discount or issued invoice.
  const rows=await tx.query("SELECT id::text,library_id::text,subscription_id::text,revision,currency,subtotal_minor::text,discount_minor::text FROM public.superadmin_billing_invoices WHERE id=$1::uuid AND library_id=$2::uuid AND revision=$3 AND deleted_at IS NULL AND invoice_number IS NULL AND issued_at IS NULL AND payment_status IS NULL AND current_database()=$4 FOR UPDATE",[invoiceId,libraryId,revision,this.masterDatabase]);active();
  invariant(Array.isArray(rows)&&rows.length===1,'BILLING.QUOTE.DRAFT_UNAVAILABLE');const r=rows[0];
  invariant(r.id===invoiceId&&r.library_id===libraryId&&uuid(r.subscription_id)&&r.revision===revision&&typeof r.currency==='string'&&/^[A-Z]{3}$/.test(r.currency)&&minor(r.subtotal_minor)&&r.discount_minor==='0','BILLING.QUOTE.BASIS_INVALID');
  // Read all nondeleted lines, not only matching currencies; corrupted or mixed-currency lines must fail closed.
  const lines=await tx.query("SELECT id::text,currency,line_amount_minor::text,(quantity>0 AND unit_rate_minor>=0 AND quantity*unit_rate_minor::numeric=line_amount_minor::numeric) AS exact FROM public.superadmin_billing_invoice_items WHERE invoice_id=$1::uuid AND library_id=$2::uuid AND deleted_at IS NULL AND current_database()=$3 ORDER BY id LIMIT 101 FOR SHARE",[invoiceId,libraryId,this.masterDatabase]);active();
  invariant(Array.isArray(lines)&&lines.length>=1&&lines.length<=100,'BILLING.QUOTE.BASIS_INVALID');let sum=0n;const ids=new Set<string>();
  for(const line of lines){invariant(uuid(line?.id)&&!ids.has(line.id)&&line.currency===r.currency&&minor(line.line_amount_minor)&&line.exact===true,'BILLING.QUOTE.BASIS_INVALID');ids.add(line.id);sum+=BigInt(line.line_amount_minor);invariant(sum<=max,'BILLING.QUOTE.BASIS_INVALID');}
  invariant(sum===BigInt(r.subtotal_minor),'BILLING.QUOTE.BASIS_INVALID');
  return Object.freeze({invoiceId,libraryId,subscriptionId:r.subscription_id,revision,subtotalMinor:r.subtotal_minor,currency:r.currency});
 }
}
