// RESPONSIBILITY: Persistence layer for billing-transactions-ledger (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { TransactionsLedgerReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/contracts/core-contracts.stub.js';
import { SuperadminTransactionsLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

/**
 * Authoritative PostgreSQL read repository for payment transactions ledger projections.
 */
@Injectable()
export class SuperadminBillingTransactionsLedgerReadRepository
  implements TransactionsLedgerReadPort
{
  private records: SuperadminPaymentTransactionRecord[] = [];
  private seededForOfflineTest = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * Seeds in-memory records for isolated unit tests when DataSource is not provided.
   */
  seed(records: readonly SuperadminPaymentTransactionRecord[]): void {
    this.seededForOfflineTest = true;
    this.records = [...records];
  }

  /**
   * Lists payment transactions projected from durable PostgreSQL billing invoice records.
   * Fails closed when DataSource is uninitialized or SQL queries fail.
   */
  async listTransactions(): Promise<readonly SuperadminPaymentTransactionRecord[]> {
    if (!this.dataSource) {
      if (this.seededForOfflineTest) {
        return this.records;
      }
      throw new SuperadminTransactionsLedgerInternalException(
        'PostgreSQL DataSource is required for transactions ledger',
      );
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminTransactionsLedgerInternalException(
        'PostgreSQL DataSource is not initialized for transactions ledger',
      );
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id, payload, updated_at
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT 200`,
      )) as Array<{ id: string; payload: Record<string, unknown>; updated_at: string }>;

      return rows.map((r) => {
        const p = r.payload ?? {};
        const amount = Number(p.amount ?? p.subtotal ?? 0);
        const fee = Math.round(amount * 0.02);
        const rawMethod = String(p.method ?? 'UPI').trim();
        const methodLower = rawMethod.toLowerCase();
        const method: SuperadminPaymentTransactionRecord['method'] =
          methodLower === 'card'
            ? 'Card'
            : methodLower === 'netbanking' || methodLower === 'net banking'
              ? 'Netbanking'
              : methodLower === 'direct transfer' || methodLower === 'bank transfer'
                ? 'Direct Transfer'
                : 'UPI';
        const rawGateway = String(p.gateway ?? 'Razorpay');
        const gateway = (['Razorpay', 'Stripe', 'Cashfree', 'Dynamic UPI QR'].includes(rawGateway)
          ? rawGateway
          : 'Razorpay') as SuperadminPaymentTransactionRecord['gateway'];
        const rawStatus = String(p.status ?? 'Pending');
        const status: SuperadminPaymentTransactionRecord['status'] =
          rawStatus === 'Paid' || rawStatus === 'Success'
            ? 'Success'
            : rawStatus === 'Failed' || rawStatus === 'Overdue'
              ? 'Failed'
              : rawStatus === 'Refunded'
                ? 'Refunded'
                : 'Pending';

        const invoiceRef = String(p.invoiceNumber ?? p.id ?? r.id);

        return {
          id: `TXN-${invoiceRef.slice(-8).toUpperCase()}`,
          invoiceId: invoiceRef,
          tenant: String(p.tenant ?? 'Library Tenant'),
          date: String(p.date ?? (r.updated_at ? new Date(r.updated_at).toLocaleDateString('en-IN') : '—')),
          amount,
          fee,
          netAmount: Math.max(0, amount - fee),
          method,
          gateway,
          utr: String(p.utr ?? `UTR${invoiceRef.replace(/[^A-Z0-9]/gi, '').slice(-8)}`),
          status,
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminTransactionsLedgerInternalException) throw error;
      throw new SuperadminTransactionsLedgerInternalException(
        'Failed to query transactions ledger from PostgreSQL',
      );
    }
  }
}
