// RESPONSIBILITY: Internal posting composition only; host port must resolve authoritative settled source and chart.
// FLOW: controller/service callers -> SuperadminAccountingFinancialLedgerPostService -> AuthorizedPlatformPosting | RetryPort | SuperadminAccountingFinancialLedgerWriteRepository

import {createHash} from 'node:crypto';

import { InternalServerErrorException } from '@nestjs/common';

import {isLedgerUuid,snapshotJournal,type LedgerJournal} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';
import {SuperadminAccountingFinancialLedgerWriteRepository} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.js';

import type {EntityManager} from 'typeorm';

type Receipt={id:string;revision:number};
export interface AuthorizedPlatformPosting {
 resolve(sourceId:string):Promise<{actorId:string;journal:LedgerJournal}>;
 supportsCurrency(currency:string):Promise<boolean>;
}
interface RetryPort {
 run(i:{actorId:string;scopeKey:string;operation:string;key:string;fingerprint:string},fn:(manager:EntityManager)=>Promise<Receipt>):Promise<Receipt>;
}
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
 * superadmin-accounting-financial-ledger-post.service implementation.
 */
export class SuperadminAccountingFinancialLedgerPostService {
 constructor(private readonly authority:AuthorizedPlatformPosting,private readonly retry:RetryPort,private readonly repository:SuperadminAccountingFinancialLedgerWriteRepository){}
 async post(sourceId:string,key:string):Promise<Receipt>{
  if(typeof key!=='string'||!v4.test(key))throw new InternalServerErrorException('ACCOUNTING.LEDGER.IDEMPOTENCY_KEY_INVALID');
  if(!isLedgerUuid(sourceId))throw new InternalServerErrorException('ACCOUNTING.LEDGER.SOURCE_UNVERIFIED');
  const resolved=await this.authority.resolve(sourceId);
  if(!resolved||typeof resolved!=='object')throw new InternalServerErrorException('ACCOUNTING.LEDGER.SOURCE_UNVERIFIED');
  const actorId=resolved.actorId;
  if(!isLedgerUuid(actorId))throw new InternalServerErrorException('ACCOUNTING.LEDGER.SOURCE_UNVERIFIED');
  const journal=snapshotJournal(resolved.journal);
  if(journal.sourceId!==sourceId)throw new InternalServerErrorException('ACCOUNTING.LEDGER.SOURCE_UNVERIFIED');
  if(await this.authority.supportsCurrency(journal.currency)!==true)throw new InternalServerErrorException('ACCOUNTING.LEDGER.CURRENCY_UNSUPPORTED');
  const fingerprint=createHash('sha256').update(JSON.stringify(journal)).digest('hex');
  return this.retry.run({actorId,scopeKey:journal.libraryId,operation:'accounting.platform.ledger.post',key,fingerprint},m=>this.repository.insert(m,journal));
 }
}
