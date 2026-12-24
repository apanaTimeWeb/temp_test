// RESPONSIBILITY: Formats accounting-financial-ledger domain records into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAccountingFinancialLedgerQueryController -> SuperadminAccountingFinancialLedgerRagMapper -> markdown output

import type { AccountingLedgerJournalSummary } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';

export interface AccountingFinancialLedgerRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-accounting-financial-ledger';
  readonly total: number;
  readonly document: string;
}

/**
 * Self-contained RAG markdown projection mapper for accounting-financial-ledger.
 * Intent: Serialize ledger journal summaries into concise, token-efficient markdown for LLM/RAG consumers.
 * Edge Cases: Handles empty record lists cleanly without throwing.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAccountingFinancialLedgerRagMapper {
  /**
   * @description Converts journal summary records into a compact markdown projection.
   * @param records - Ledger journal summary records.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(records: readonly AccountingLedgerJournalSummary[]): AccountingFinancialLedgerRagDocument {
    if (records.length === 0) {
      return {
        format: 'rag',
        module: 'superadmin-accounting-financial-ledger',
        total: 0,
        document: '# Superadmin Financial Ledger Journals (0)\n\n- No matching ledger journals found.',
      };
    }

    const safe = (v: unknown) => String(v ?? '').replace(/[\r\n\t`|\u0000-\u001F\u007F]+/g, ' ').trim();
    const lines = records.map(
      (r, i) =>
        `${i + 1}. **${safe(r.referenceType)} ${safe(r.referenceId)}** | Journal: \`${safe(r.journalId)}\` | Library: \`${safe(r.libraryId)}\` | Debit: ${safe(r.totalDebitMinor)} ${safe(r.currency)} | Credit: ${safe(r.totalCreditMinor)} ${safe(r.currency)} | Posted: ${safe(r.postedAt)}`,
    );

    return {
      format: 'rag',
      module: 'superadmin-accounting-financial-ledger',
      total: records.length,
      document: `# Superadmin Financial Ledger Journals (${records.length})\n\n${lines.join('\n')}`,
    };
  }
}
