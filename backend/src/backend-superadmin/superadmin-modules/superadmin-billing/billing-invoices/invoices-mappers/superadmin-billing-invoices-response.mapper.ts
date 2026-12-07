import { Injectable } from '@nestjs/common';
import { computeBillingInvoicesKpiSummary } from '../invoices-domain/superadmin-billing-invoices-read-model.domain.ts';
import type { SuperadminBillingInvoicesCommandResponseDto } from '../invoices-dto/superadmin-billing-invoices-command-response.dto.ts';
import type { SuperadminBillingInvoicesInvoiceDetailResponseDto } from '../invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.ts';
import type { SuperadminBillingInvoicesInvoiceListResponseDto } from '../invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.ts';
import type { SuperadminBillingInvoiceRecord } from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from './superadmin-billing-invoices-financial-ledger-entry.mapper.ts';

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
    allItemsForSummary?: readonly SuperadminBillingInvoiceRecord[];
  }): SuperadminBillingInvoicesInvoiceListResponseDto {
    const summarySource = input.allItemsForSummary ?? input.items;
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: computeBillingInvoicesKpiSummary(summarySource),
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
