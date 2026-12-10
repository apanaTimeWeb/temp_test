// RESPONSIBILITY: Owner-local exact journal invariants; no gateway, account-code or tax assumptions.
// FLOW: SuperadminAccountingFinancialLedgerPostService | SuperadminAccountingFinancialLedgerWriteRepository -> SuperadminAccountingFinancialLedgerValidationError

export type LedgerDirection='DEBIT'|'CREDIT';
export interface LedgerLine {readonly accountId:string;readonly direction:LedgerDirection;readonly amountMinorUnits:string}
export interface LedgerJournal {readonly libraryId:string;readonly currency:string;readonly reference:string;readonly sourceType:string;readonly sourceId:string;readonly occurredAt:string;readonly reversalOfId:string|null;readonly lines:readonly LedgerLine[]}
export class SuperadminAccountingFinancialLedgerValidationError extends Error {
 constructor(readonly field:string){super('ACCOUNTING.LEDGER.INVALID.'+field)}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isLedgerUuid=(value:unknown):value is string=>typeof value==='string'&&uuid.test(value);
const max=9223372036854775807n;
const fail=(field:string):never=>{throw new SuperadminAccountingFinancialLedgerValidationError(field)};
export function validateJournal(j:LedgerJournal):void{
 if(!j||!isLedgerUuid(j.libraryId)||!isLedgerUuid(j.sourceId)||(j.reversalOfId!==null&&!isLedgerUuid(j.reversalOfId)))fail('scope');
 if(typeof j.currency!=='string'||!/^[A-Z]{3}$/.test(j.currency))fail('currency');
 if(typeof j.reference!=='string'||j.reference.trim()!==j.reference||j.reference.length<1||j.reference.length>128)fail('reference');
 if(typeof j.sourceType!=='string'||!/^[A-Z][A-Z0-9_]{0,63}$/.test(j.sourceType))fail('sourceType');
 if(typeof j.occurredAt!=='string'||!Number.isFinite(Date.parse(j.occurredAt))||new Date(j.occurredAt).toISOString()!==j.occurredAt)fail('occurredAt');
 if(!Array.isArray(j.lines)||j.lines.length<2||j.lines.length>100)fail('lines');
 let debits=0n,credits=0n;const accounts=new Set<string>();
 for(const l of j.lines){
  if(!l||!isLedgerUuid(l.accountId)||!['DEBIT','CREDIT'].includes(l.direction))fail('line');
  if(typeof l.amountMinorUnits!=='string'||!/^[1-9][0-9]{0,18}$/.test(l.amountMinorUnits))fail('amount');
  const amount=BigInt(l.amountMinorUnits);if(amount>max)fail('amount');
  accounts.add(l.accountId);
  if(l.direction==='DEBIT')debits+=amount;else credits+=amount;
 }
 if(debits!==credits||accounts.size<2)fail('balance');
}
// Capture only known scalar fields before any asynchronous authorization or SQL work.
export function snapshotJournal(input:LedgerJournal):LedgerJournal{
 if(!input||typeof input!=='object')fail('scope');
 const {libraryId,currency,reference,sourceType,sourceId,occurredAt,reversalOfId,lines}=input;
 if(!Array.isArray(lines)||lines.length<2||lines.length>100)fail('lines');
 const count=lines.length;const copied:LedgerLine[]=[];
 for(let i=0;i<count;i++){
  const line=lines[i];if(!line||typeof line!=='object')fail('line');
  const {accountId,direction,amountMinorUnits}=line;
  copied.push(Object.freeze({accountId,direction,amountMinorUnits}));
 }
 const journal=Object.freeze({libraryId,currency,reference,sourceType,sourceId,occurredAt,reversalOfId,lines:Object.freeze(copied)});
 validateJournal(journal);return journal;
}
export function reverseJournalLines(lines:readonly LedgerLine[]):LedgerLine[]{
 return lines.map(l=>({accountId:l.accountId,direction:l.direction==='DEBIT'?'CREDIT':'DEBIT',amountMinorUnits:l.amountMinorUnits}));
}
