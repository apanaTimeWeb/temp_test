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

@Injectable()
export class SuperadminBillingInvoicesRagMapper {
  toRagDocument(
    list: SuperadminBillingInvoicesInvoiceListResponseDto,
  ): SuperadminBillingInvoicesRagDocument {
    const lines: string[] = [
      '# Superadmin Billing & Invoices',
      `- Total Invoices: ${list.summary.totalInvoices} | Paid: ${list.summary.paidCount} | Overdue: ${list.summary.overdueCount} | Failed: ${list.summary.failedCount}`,
      `- Billed: ${list.summary.totalBilledAmount} | Collected: ${list.summary.totalCollectedAmount} | Outstanding: ${list.summary.totalOutstandingAmount}`,
      '',
      '## Invoices',
    ];

    for (const inv of list.items) {
      lines.push(
        `- [${inv.invoiceNumber}] ${inv.tenant} | Cycle: ${inv.billingCycle} | Amount: ${inv.amount} | Balance: ${inv.balanceDue} | Status: ${inv.status}`,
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
