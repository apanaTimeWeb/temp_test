// RESPONSIBILITY: Persistence layer for billing-transactions-ledger (read): parameterized PostgreSQL projection with BigInt paise math; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository -> PostgreSQL (public.superadmin_billing_invoices_records, same-DB read-only)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { TransactionsLedgerReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/contracts/core-contracts.stub.js';
import {
  computeGatewayFeePaise,
  computeNetAmountPaise,
  fromMinorPaise,
  toMinorPaise,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-domain/superadmin-billing-transactions-ledger-read-model.domain.js';
import { SuperadminTransactionsLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import type {
  PaymentTransactionGateway,
  PaymentTransactionMethod,
  PaymentTransactionStatus,
  SuperadminPaymentTransactionRecord,
  TransactionsLedgerQueryFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

interface RawInvoiceProjectionRow {
  id: string;
  invoice_number?: string | null;
  tenant?: string | null;
  amount?: string | number | null;
  method?: string | null;
  gateway?: string | null;
  status?: string | null;
  utr?: string | null;
  failure_reason?: string | null;
  invoice_date?: string | null;
  updated_at?: string | Date | null;
}

const SQL_BASE_SELECT = `SELECT id::text AS id, invoice_number, tenant,
  COALESCE(amount, subtotal, 0)::numeric(18,2)::text AS amount,
  method, gateway, status, utr, failure_reason, invoice_date, updated_at
  FROM public.superadmin_billing_invoices_records`;

function normalizeMethod(raw?: string | null): PaymentTransactionMethod {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'card') return 'Card';
  if (value === 'netbanking' || value === 'net banking') return 'Netbanking';
  if (value === 'direct transfer' || value === 'bank transfer') return 'Direct Transfer';
  return 'UPI';
}

function normalizeGateway(raw?: string | null): PaymentTransactionGateway {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'stripe') return 'Stripe';
  if (value === 'cashfree') return 'Cashfree';
  if (value === 'dynamic upi qr') return 'Dynamic UPI QR';
  return 'Razorpay';
}

function normalizeStatus(raw?: string | null): PaymentTransactionStatus {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'paid' || value === 'success') return 'Success';
  if (value === 'failed' || value === 'overdue') return 'Failed';
  if (value === 'refunded') return 'Refunded';
  return 'Pending';
}

function normalizeIsoDate(invoiceDate?: string | null, updatedAt?: string | Date | null): string {
  const trimmed = typeof invoiceDate === 'string' ? invoiceDate.trim() : '';
  if (trimmed) return trimmed;
  if (!updatedAt) return '';
  const parsed = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
}

function buildFilterClause(filter?: TransactionsLedgerQueryFilter): { where: string; params: string[] } {
  const clauses: string[] = ['deleted_at IS NULL'];
  const params: string[] = [];

  if (filter?.status) {
    if (filter.status === 'Success') clauses.push(`LOWER(TRIM(COALESCE(status, ''))) IN ('paid', 'success')`);
    else if (filter.status === 'Failed') clauses.push(`LOWER(TRIM(COALESCE(status, ''))) IN ('failed', 'overdue')`);
    else if (filter.status === 'Refunded') clauses.push(`LOWER(TRIM(COALESCE(status, ''))) = 'refunded'`);
    else clauses.push(`LOWER(TRIM(COALESCE(status, ''))) NOT IN ('paid', 'success', 'failed', 'overdue', 'refunded')`);
  }

  if (filter?.gateway) {
    const key = filter.gateway.toLowerCase();
    if (key === 'razorpay') {
      clauses.push(`LOWER(TRIM(COALESCE(gateway, ''))) NOT IN ('stripe', 'cashfree', 'dynamic upi qr')`);
    } else {
      params.push(key);
      clauses.push(`LOWER(TRIM(COALESCE(gateway, ''))) = $${params.length}`);
    }
  }

  if (filter?.method) {
    if (filter.method === 'Card') clauses.push(`LOWER(TRIM(COALESCE(method, ''))) = 'card'`);
    else if (filter.method === 'Netbanking') clauses.push(`LOWER(TRIM(COALESCE(method, ''))) IN ('netbanking', 'net banking')`);
    else if (filter.method === 'Direct Transfer') clauses.push(`LOWER(TRIM(COALESCE(method, ''))) IN ('direct transfer', 'bank transfer')`);
    else clauses.push(`LOWER(TRIM(COALESCE(method, ''))) NOT IN ('card', 'netbanking', 'net banking', 'direct transfer', 'bank transfer')`);
  }

  return { where: clauses.join(' AND '), params };
}

function mapRowToRecord(row: RawInvoiceProjectionRow): SuperadminPaymentTransactionRecord {
  const amountPaise = toMinorPaise(row.amount ?? 0);
  const feePaise = computeGatewayFeePaise(amountPaise);
  const netPaise = computeNetAmountPaise(amountPaise, feePaise);
  const invoiceRef = row.invoice_number && row.invoice_number.trim() ? row.invoice_number.trim() : row.id;
  const tenant = row.tenant && row.tenant.trim() ? row.tenant.trim() : '';
  const utr = row.utr && row.utr.trim() ? row.utr.trim() : '';
  const failureReason = row.failure_reason && row.failure_reason.trim() ? row.failure_reason.trim() : undefined;

  return {
    id: `TXN-${invoiceRef.slice(-8).toUpperCase()}`,
    invoiceId: invoiceRef,
    tenant,
    date: normalizeIsoDate(row.invoice_date, row.updated_at),
    amount: fromMinorPaise(amountPaise),
    fee: fromMinorPaise(feePaise),
    netAmount: fromMinorPaise(netPaise),
    method: normalizeMethod(row.method),
    gateway: normalizeGateway(row.gateway),
    utr,
    status: normalizeStatus(row.status),
    ...(failureReason ? { failureReason } : {}),
  };
}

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
   * Applies parameterized allowlisted filters and fails closed when DataSource is uninitialized or queries fail.
   */
  async listTransactions(
    filter?: TransactionsLedgerQueryFilter,
  ): Promise<readonly SuperadminPaymentTransactionRecord[]> {
    if (!this.dataSource) {
      if (this.seededForOfflineTest) {
        return this.records.filter(
          (item) =>
            (!filter?.status || item.status === filter.status) &&
            (!filter?.gateway || item.gateway === filter.gateway) &&
            (!filter?.method || item.method === filter.method),
        );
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
      const { where, params } = buildFilterClause(filter);
      const sql = `${SQL_BASE_SELECT} WHERE ${where} ORDER BY updated_at DESC, id DESC LIMIT 200`;
      const rows = (await this.dataSource.query(sql, params)) as RawInvoiceProjectionRow[];
      return rows.map(mapRowToRecord);
    } catch (error: unknown) {
      if (error instanceof SuperadminTransactionsLedgerInternalException) throw error;
      throw new SuperadminTransactionsLedgerInternalException(
        'Failed to query transactions ledger from PostgreSQL',
      );
    }
  }
}
