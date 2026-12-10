// RESPONSIBILITY: Pure owner-local draft aggregate arithmetic; no payment or legal issuance.
// FLOW: SuperadminBillingInvoicesDraftCreateService | SuperadminBillingInvoicesDraftPersistenceError | SuperadminBillingInvoicesInvoiceMapper | SuperadminBillingInvoicesWriteRepository -> SuperadminBillingInvoicesDraftValidationError

export interface DraftLine {
  description: string;
  quantity: string;
  unitRateMinor: string;
  lineAmountMinor: string;
  currency: string;
}
export interface InvoiceDraft {
  currency: string;
  subtotalMinor: string;
  discountMinor: string;
  taxMinor: string;
  amountMinor: string;
  cgstMinor: string | null;
  sgstMinor: string | null;
  igstMinor: string | null;
  lines: readonly DraftLine[];
}
export class SuperadminBillingInvoicesDraftValidationError extends Error {
  readonly code = 'BILLING.INVOICE.DRAFT_INVALID';
  constructor(readonly field: string) { super('Invalid invoice draft field: '+field); }
}
const fail=(field:string):never=>{throw new SuperadminBillingInvoicesDraftValidationError(field);};
const MAX=9223372036854775807n;
function minor(value:string,field:string):bigint {
  if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(value))return fail(field);
  const n=BigInt(value);if(n>MAX)return fail(field);return n;
}
function currency(value:string):void {
  // Exact supported ISO currency membership is a future host policy; enforce shape locally.
  if(typeof value!=='string'||!/^[A-Z]{3}$/.test(value))fail('currency');
}
export function calculateDraftLineAmount(quantity:string,rateMinor:string):string {
  if(typeof quantity!=='string'||!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,4})?$/.test(quantity))return fail('quantity');
  const [whole,fraction='']=quantity.split('.');
  const units=BigInt(whole)*10000n+BigInt(fraction.padEnd(4,'0'));
  if(units<=0n)return fail('quantity');
  const raw=units*minor(rateMinor,'unitRateMinor');
  // Never silently round fractional smallest units; rounding policy is not frozen.
  if(raw%10000n!==0n)return fail('lineAmountMinor');
  const amount=raw/10000n;
  if(amount>MAX)return fail('lineAmountMinor');
  return amount.toString();
}
export function validateInvoiceDraft(d:InvoiceDraft):void {
  if(!d||typeof d!=='object')fail('draft');
  currency(d.currency);
  if(!Array.isArray(d.lines)||d.lines.length===0)fail('lines');
  let sum=0n;
  for(const line of d.lines){
    if(!line||typeof line!=='object')fail('line');
    if(typeof line.description!=='string'||line.description.trim().length<1||line.description.length>500)fail('description');
    if(line.currency!==d.currency)fail('lineCurrency');
    if(calculateDraftLineAmount(line.quantity,line.unitRateMinor)!==line.lineAmountMinor)fail('lineAmountMinor');
    sum+=minor(line.lineAmountMinor,'lineAmountMinor');if(sum>MAX)fail('subtotalMinor');
  }
  const subtotal=minor(d.subtotalMinor,'subtotalMinor'),discount=minor(d.discountMinor,'discountMinor'),tax=minor(d.taxMinor,'taxMinor'),total=minor(d.amountMinor,'amountMinor');
  if(sum!==subtotal||discount>subtotal||subtotal-discount+tax!==total)fail('totals');
  if(d.cgstMinor===null&&d.sgstMinor===null&&d.igstMinor===null)return;
  if(d.igstMinor!==null&&d.cgstMinor===null&&d.sgstMinor===null){
    if(minor(d.igstMinor,'igstMinor')!==tax)fail('taxSplit');
    return;
  }
  if(d.cgstMinor!==null&&d.sgstMinor!==null&&d.igstMinor===null){
    if(minor(d.cgstMinor,'cgstMinor')+minor(d.sgstMinor,'sgstMinor')!==tax)fail('taxSplit');
    return;
  }
  fail('taxSplit');
}

// Keep draft data owner-local; snapshot all validated values before awaiting external ports.
export function snapshotInvoiceDraft(input:InvoiceDraft):InvoiceDraft {
  if(!input||typeof input!=='object')return fail('draft');
  const {currency,subtotalMinor,discountMinor,taxMinor,amountMinor,cgstMinor,sgstMinor,igstMinor,lines}=input;
  if(!Array.isArray(lines)||lines.length<1||lines.length>100)return fail('lines');
  const count=lines.length;const copied:DraftLine[]=[];
  for(let i=0;i<count;i++){
    const line=lines[i];if(!line||typeof line!=='object')return fail('line');
    const {description,quantity,unitRateMinor,lineAmountMinor,currency}=line;
    copied.push(Object.freeze({description,quantity,unitRateMinor,lineAmountMinor,currency}));
  }
  const draft=Object.freeze({currency,subtotalMinor,discountMinor,taxMinor,amountMinor,cgstMinor,sgstMinor,igstMinor,lines:Object.freeze(copied)});
  validateInvoiceDraft(draft);return draft;
}
