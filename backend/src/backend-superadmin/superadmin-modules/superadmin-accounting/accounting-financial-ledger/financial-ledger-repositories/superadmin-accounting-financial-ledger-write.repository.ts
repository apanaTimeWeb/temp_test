// RESPONSIBILITY: Persist an internally authorized balanced journal using the host-owned transaction.
// FLOW: SuperadminAccountingFinancialLedgerPostService -> SuperadminAccountingFinancialLedgerWriteRepository -> PostgreSQL (libraries, superadmin_accounting_ledger_journals, superadmin_accounting_ledger_entries)

import {randomUUID} from 'node:crypto';

import { InternalServerErrorException } from '@nestjs/common';

import {snapshotJournal,type LedgerJournal} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';

import type {EntityManager} from 'typeorm';

/**
 * superadmin-accounting-financial-ledger-write.repository implementation.
 */
export class SuperadminAccountingFinancialLedgerWriteRepository {
 async insert(manager:EntityManager,input:LedgerJournal):Promise<{id:string;revision:number}>{
  if(manager.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('ACCOUNTING.LEDGER.TRANSACTION_REQUIRED');
  const j=snapshotJournal(input);
  const id=randomUUID();
  const library=await manager.query('SELECT id FROM public.libraries WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[j.libraryId]);
  if(!Array.isArray(library)||library.length!==1||library[0]?.id!==j.libraryId)throw new InternalServerErrorException('ACCOUNTING.LEDGER.LIBRARY_UNAVAILABLE');
  await manager.query('INSERT INTO public.superadmin_accounting_ledger_journals(id,library_id,journal_reference,currency,occurred_at,source_type,source_id,reversal_of_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',[id,j.libraryId,j.reference,j.currency,j.occurredAt,j.sourceType,j.sourceId,j.reversalOfId]);
  // Stable lock ordering reduces concurrent posting deadlocks; DB guards verify scope/currency/account status.
  for(const line of [...j.lines].sort((a,b)=>a.accountId.localeCompare(b.accountId)))await manager.query('INSERT INTO public.superadmin_accounting_ledger_entries(id,library_id,journal_id,account_id,direction,amount_minor_units,currency) VALUES ($1,$2,$3,$4,$5,$6,$7)',[randomUUID(),j.libraryId,id,line.accountId,line.direction,line.amountMinorUnits,j.currency]);
  return {id,revision:0};
 }
}
