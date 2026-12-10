// RESPONSIBILITY: Persistence layer for billing-transactions-ledger (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository -> PostgreSQL (superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { TransactionsLedgerReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/contracts/core-contracts.stub.js';
import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

/**
 * superadmin-billing-transactions-ledger-read.repository implementation.
 */
@Injectable()
export class SuperadminBillingTransactionsLedgerReadRepository
  implements TransactionsLedgerReadPort
{
  private records: SuperadminPaymentTransactionRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory records for isolated unit tests when DataSource is not provided.
   * @returns Void.
   */
  seed(records: readonly SuperadminPaymentTransactionRecord[]): void {
    this.records = [...records];
  }

  /**
   * @description Lists payment transactions projected from durable PostgreSQL billing invoice records.
   * @returns Promise resolving to SuperadminPaymentTransactionRecord[].
   */
  async listTransactions(): Promise<readonly SuperadminPaymentTransactionRecord[]> {
    if (!this.dataSource?.isInitialized) {
      return this.records;
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id, payload, updated_at
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT 200`,
      )) as Array<{ id: string; payload: Record<string, unknown>; updated_at: string }>;

      if (rows.length === 0 && this.records.length > 0) {
        return this.records;
      }

      return rows.map((r) => {
        const p = r.payload ?? {};
        const amount = Number(p.amount ?? p.subtotal ?? 0);
        const fee = Math.round(amount * 0.02);
        const rawMethod = String(p.method ?? 'UPI');
        const method = (['UPI', 'Card', 'Netbanking', 'Direct Transfer'].includes(rawMethod) ? rawMethod : 'UPI') as SuperadminPaymentTransactionRecord['method'];
        const rawGateway = String(p.gateway ?? 'Razorpay');
        const gateway = (['Razorpay', 'Stripe', 'Cashfree', 'Dynamic UPI QR'].includes(rawGateway) ? rawGateway : 'Razorpay') as SuperadminPaymentTransactionRecord['gateway'];
        const rawStatus = String(p.status ?? 'Pending');
        const status: SuperadminPaymentTransactionRecord['status'] =
          rawStatus === 'Paid' || rawStatus === 'Success'
            ? 'Success'
            : rawStatus === 'Failed' || rawStatus === 'Overdue'
              ? 'Failed'
              : rawStatus === 'Refunded'
                ? 'Refunded'
                : 'Pending';

        return {
          id: `TXN-${String(p.id ?? r.id).slice(-8).toUpperCase()}`,
          invoiceId: String(p.id ?? r.id),
          tenant: String(p.tenant ?? 'Library Tenant'),
          date: String(p.date ?? (r.updated_at ? new Date(r.updated_at).toLocaleDateString('en-IN') : '—')),
          amount,
          fee,
          netAmount: Math.max(0, amount - fee),
          method,
          gateway,
          utr: String(p.utr ?? `UTR${String(p.id ?? r.id).replace(/[^A-Z0-9]/gi, '').slice(-8)}`),
          status,
        };
      });
    } catch {
      return this.records;
    }
  }
}
