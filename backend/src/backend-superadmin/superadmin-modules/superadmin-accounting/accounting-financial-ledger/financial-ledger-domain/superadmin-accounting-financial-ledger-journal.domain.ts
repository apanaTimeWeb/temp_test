// RESPONSIBILITY: Owner-local exact journal invariants; no gateway, account-code or tax assumptions.
export type LedgerDirection='DEBIT'|'CREDIT';
export interface LedgerLine {readonly accountId:string;readonly direction:LedgerDirection;readonly amountMinorUnits:string}
export interface LedgerJournal {readonly gymId:string;readonly currency:string;readonly reference:string;readonly sourceType:string;readonly sourceId:string;readonly occurredAt:string;readonly reversalOfId:string|null;readonly lines:readonly LedgerLine[]}
export class SuperadminAccountingFinancialLedgerValidationError extends Error {
 constructor(readonly field:string){super('ACCOUNTING.LEDGER.INVALID.'+field)}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const max=9223372036854775807n;
const fail=(field:string):never=>{throw new SuperadminAccountingFinancialLedgerValidationError(field)};
export function validateJournal(j:LedgerJournal):void{
 if(!j||!uuid.test(j.gymId)||!uuid.test(j.sourceId)||(j.reversalOfId!==null&&!uuid.test(j.reversalOfId)))fail('scope');
 if(typeof j.currency!=='string'||!/^[A-Z]{3}$/.test(j.currency))fail('currency');
 if(typeof j.reference!=='string'||j.reference.trim()!==j.reference||j.reference.length<1||j.reference.length>128)fail('reference');
 if(typeof j.sourceType!=='string'||!/^[A-Z][A-Z0-9_]{0,63}$/.test(j.sourceType))fail('sourceType');
 if(typeof j.occurredAt!=='string'||!Number.isFinite(Date.parse(j.occurredAt))||new Date(j.occurredAt).toISOString()!==j.occurredAt)fail('occurredAt');
 if(!Array.isArray(j.lines)||j.lines.length<2||j.lines.length>100)fail('lines');
 let debits=0n,credits=0n;const accounts=new Set<string>();
 for(const l of j.lines){
  if(!l||!uuid.test(l.accountId)||!['DEBIT','CREDIT'].includes(l.direction))fail('line');
  if(typeof l.amountMinorUnits!=='string'||!/^[1-9][0-9]{0,18}$/.test(l.amountMinorUnits))fail('amount');
  const amount=BigInt(l.amountMinorUnits);if(amount>max)fail('amount');
  accounts.add(l.accountId);
  if(l.direction==='DEBIT')debits+=amount;else credits+=amount;
 }
 if(debits!==credits||accounts.size<2)fail('balance');
}
export function reverseJournalLines(lines:readonly LedgerLine[]):LedgerLine[]{
 return lines.map(l=>({accountId:l.accountId,direction:l.direction==='DEBIT'?'CREDIT':'DEBIT',amountMinorUnits:l.amountMinorUnits}));
}
