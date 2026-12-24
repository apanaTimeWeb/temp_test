// RESPONSIBILITY: Pure mapping for billing-invoices (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesInvoiceListQueryService | +1 more -> SuperadminBillingInvoicesResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import { computeBillingInvoicesKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.js';

import type { SuperadminBillingInvoicesCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-command-response.dto.js';
import type { SuperadminBillingInvoicesInvoiceDetailResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.js';
import type { SuperadminBillingInvoicesInvoiceListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.js';
import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@Injectable()
export class SuperadminBillingInvoicesResponseMapper {
  constructor(
    private readonly ledgerMapper: SuperadminBillingInvoicesFinancialLedgerEntryMapper,
  ) {}

  toListResponse(input: {
    items: readonly SuperadminBillingInvoiceRecord[];
    total: number;
    page: number;
    limit: number;
    summary?: SuperadminBillingInvoicesKpiSummary;
    allItemsForSummary?: readonly SuperadminBillingInvoiceRecord[];
  }): SuperadminBillingInvoicesInvoiceListResponseDto {
    const summary = input.summary ?? computeBillingInvoicesKpiSummary(input.allItemsForSummary ?? input.items);
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary,
      meta: buildPaginationMeta(input.total, input.page, input.limit),
      generatedAt: new Date().toISOString(),
    };
  }

  toDetailResponse(
    invoice: SuperadminBillingInvoiceRecord,
  ): SuperadminBillingInvoicesInvoiceDetailResponseDto {
    return {
      invoice,
      ledgerEntries: this.ledgerMapper.toLedgerEntries(invoice),
      generatedAt: new Date().toISOString(),
    };
  }

  toCommandResponse(input: {
    operation: string;
    invoice: SuperadminBillingInvoiceRecord;
    idempotencyKey?: string | null;
    eventType: string;
  }): SuperadminBillingInvoicesCommandResponseDto {
    return {
      success: true,
      operation: input.operation,
      invoice: input.invoice,
      idempotencyKey: input.idempotencyKey ?? null,
      eventType: input.eventType,
      occurredAt: new Date().toISOString(),
    };
  }
}
