// RESPONSIBILITY: Validate proposed immutable financial evidence, without verifying provider/legal authority.
// FLOW: services/repositories -> SuperadminBillingInvoicesFinancialEvidenceError

export interface FinancialEvidenceBase {
 readonly invoiceId:string; readonly libraryId:string; readonly journalId:string; readonly currency:string;
 readonly amountMinor:string; readonly occurredAt:string; readonly evidenceDigest:string;
}
export interface PaymentReceiptEvidence extends FinancialEvidenceBase {
 readonly providerKey:string; readonly providerAccountRef:string; readonly providerReference:string;
 readonly paymentMethod:string; readonly feeMinor:string; readonly netAmountMinor:string;
}
export interface CreditNoteEvidence extends FinancialEvidenceBase {
 readonly creditNoteNumber:string; readonly reason:string; readonly originalJournalId:string;
}
export class SuperadminBillingInvoicesFinancialEvidenceError extends Error {
 constructor(readonly field:string){super('BILLING.FINANCIAL_EVIDENCE.INVALID.'+field)}
}
const invalid=(field:string):never=>{throw new SuperadminBillingInvoicesFinancialEvidenceError(field)};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const max=9223372036854775807n;
const identity=(value:unknown,field:string)=>{if(typeof value!=='string'||!uuid.test(value))invalid(field)};
function textField(value:unknown,field:string,maxLength:number):void {
 if(typeof value!=='string'||value.trim()!==value||value.length<1||value.length>maxLength||/[\u0000-\u001f\u007f]/.test(value))invalid(field);
}
function minor(value:unknown,field:string,zeroAllowed=false):bigint{
 if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(value))return invalid(field);
 const n=BigInt(value);if(n>max||(!zeroAllowed&&n===0n))return invalid(field);return n;
}
function base(v:FinancialEvidenceBase):bigint{
 if(!v)return invalid('evidence');
 identity(v.invoiceId,'invoiceId');identity(v.libraryId,'libraryId');identity(v.journalId,'journalId');
 if(typeof v.currency!=='string'||!/^[A-Z]{3}$/.test(v.currency))invalid('currency');
 if(typeof v.evidenceDigest!=='string'||!/^[0-9a-f]{64}$/.test(v.evidenceDigest))invalid('evidenceDigest');
 if(typeof v.occurredAt!=='string'||!Number.isFinite(Date.parse(v.occurredAt))||new Date(v.occurredAt).toISOString()!==v.occurredAt)invalid('occurredAt');
 return minor(v.amountMinor,'amountMinor');
}
export function validatePaymentReceiptEvidence(v:PaymentReceiptEvidence):void{
 const gross=base(v);
 if(typeof v.providerKey!=='string'||!/^[A-Z][A-Z0-9_]{0,63}$/.test(v.providerKey))invalid('providerKey');
 textField(v.providerAccountRef,'providerAccountRef',256);textField(v.providerReference,'providerReference',256);textField(v.paymentMethod,'paymentMethod',64);
 const fee=minor(v.feeMinor,'feeMinor',true),net=minor(v.netAmountMinor,'netAmountMinor',true);
 if(fee>gross||net!==gross-fee)invalid('netAmountMinor');
}
export function validateFullCreditNoteEvidence(v:CreditNoteEvidence,issuedInvoiceAmountMinor:string):void{
 const amount=base(v);identity(v.originalJournalId,'originalJournalId');
 if(v.journalId===v.originalJournalId)invalid('reversalJournal');
 textField(v.creditNoteNumber,'creditNoteNumber',128);textField(v.reason,'reason',500);
 if(amount!==minor(issuedInvoiceAmountMinor,'issuedInvoiceAmountMinor'))invalid('fullCreditAmount');
}
// Shape checks are NOT authorization, ISO membership validation, signature verification,
// journal verification or legal credit-note validation. Do not register a live writer.
