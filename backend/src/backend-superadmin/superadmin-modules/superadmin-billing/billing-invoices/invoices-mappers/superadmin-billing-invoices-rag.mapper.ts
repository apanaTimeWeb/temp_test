// RESPONSIBILITY: Pure mapping for billing-invoices (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminBillingInvoicesInvoiceListQueryService -> SuperadminBillingInvoicesRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminBillingInvoicesInvoiceListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.js';

export interface SuperadminBillingInvoicesRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-billing-invoices';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalBilledAmount: number;
    readonly totalOutstandingAmount: number;
    readonly generatedAt: string;
  };
}

const sanitizeRagCell = (value: unknown): string =>
  String(value ?? '').replace(/[\r\n\t`|\u0000-\u001F\u007F]+/g, ' ').trim();

@Injectable()
export class SuperadminBillingInvoicesRagMapper {
  toRagDocument(
    list: SuperadminBillingInvoicesInvoiceListResponseDto,
  ): SuperadminBillingInvoicesRagDocument {
    const totalPages = Math.max(1, Math.ceil(list.total / Math.max(1, list.limit)));
    const lines: string[] = [
      '# Superadmin Billing & Invoices',
      `- Page: ${list.page} of ${totalPages} (Showing ${list.items.length} of ${list.total})`,
      `- Total Invoices: ${list.summary.totalInvoices} | Paid: ${list.summary.paidCount} | Overdue: ${list.summary.overdueCount} | Failed: ${list.summary.failedCount}`,
      `- Billed: ${list.summary.totalBilledAmount} | Collected: ${list.summary.totalCollectedAmount} | Outstanding: ${list.summary.totalOutstandingAmount}`,
      '',
      '## Invoices',
    ];

    for (const inv of list.items) {
      lines.push(
        `- [${sanitizeRagCell(inv.invoiceNumber)}] ${sanitizeRagCell(inv.tenant)} | Cycle: ${sanitizeRagCell(inv.billingCycle)} | Amount: ${inv.amount} | Balance: ${inv.balanceDue} | Status: ${sanitizeRagCell(inv.status)}`,
      );
    }

    return {
      format: 'rag',
      module: 'superadmin-billing-invoices',
      document: lines.join('\n'),
      metadata: {
        total: list.total,
        page: list.page,
        limit: list.limit,
        totalBilledAmount: list.summary.totalBilledAmount,
        totalOutstandingAmount: list.summary.totalOutstandingAmount,
        generatedAt: list.generatedAt,
      },
    };
  }
}
