// RESPONSIBILITY: Internal posting composition only; host port must resolve authoritative settled source and chart.
import {createHash} from 'node:crypto';
import type {EntityManager} from 'typeorm';
import {validateJournal,type LedgerJournal} from '../financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';
import {SuperadminAccountingFinancialLedgerWriteRepository} from '../financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.js';
type Receipt={id:string;revision:number};
export interface AuthorizedPlatformPosting {
 resolve(sourceId:string):Promise<{actorId:string;journal:LedgerJournal}>;
 supportsCurrency(currency:string):Promise<boolean>;
}
interface RetryPort {
 run(i:{actorId:string;scopeKey:string;operation:string;key:string;fingerprint:string},fn:(manager:EntityManager)=>Promise<Receipt>):Promise<Receipt>;
}
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export class SuperadminAccountingFinancialLedgerPostService {
 constructor(private readonly authority:AuthorizedPlatformPosting,private readonly retry:RetryPort,private readonly repository:SuperadminAccountingFinancialLedgerWriteRepository){}
 async post(sourceId:string,key:string):Promise<Receipt>{
  if(!v4.test(key))throw Error('ACCOUNTING.LEDGER.IDEMPOTENCY_KEY_INVALID');
  const resolved=await this.authority.resolve(sourceId);
  if(!resolved||resolved.journal.sourceId!==sourceId)throw Error('ACCOUNTING.LEDGER.SOURCE_UNVERIFIED');
  const j=resolved.journal;
  const journal:LedgerJournal={gymId:j.gymId,currency:j.currency,reference:j.reference,sourceType:j.sourceType,sourceId:j.sourceId,occurredAt:j.occurredAt,reversalOfId:j.reversalOfId,lines:j.lines.map(l=>({accountId:l.accountId,direction:l.direction,amountMinorUnits:l.amountMinorUnits}))};
  validateJournal(journal);
  if(!await this.authority.supportsCurrency(journal.currency))throw Error('ACCOUNTING.LEDGER.CURRENCY_UNSUPPORTED');
  const fingerprint=createHash('sha256').update(JSON.stringify(journal)).digest('hex');
  return this.retry.run({actorId:resolved.actorId,scopeKey:journal.gymId,operation:'accounting.platform.ledger.post',key,fingerprint},m=>this.repository.insert(m,journal));
 }
}
