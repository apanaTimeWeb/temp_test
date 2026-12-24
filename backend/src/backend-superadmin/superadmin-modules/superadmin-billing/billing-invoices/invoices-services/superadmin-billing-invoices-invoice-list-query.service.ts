// RESPONSIBILITY: Application service for billing-invoices (invoice list query): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, SuperadminBillingInvoicesRagMapper; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesOrchestratorService | SuperadminBillingInvoicesQueryController -> SuperadminBillingInvoicesInvoiceListQueryService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | SuperadminBillingInvoicesResponseMapper | SuperadminBillingInvoicesRagMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-filter.dto.js';
import { SuperadminBillingInvoicesValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  SuperadminBillingInvoicesRagMapper,
  type SuperadminBillingInvoicesRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-rag.mapper.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { formatZodValidationMessage } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';

import type { SuperadminBillingInvoicesInvoiceListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-invoice-list-query.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesInvoiceListQueryService {
  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    private readonly responseMapper: SuperadminBillingInvoicesResponseMapper,
    private readonly ragMapper: SuperadminBillingInvoicesRagMapper,
  ) {}

  async execute(
    actor: SuperadminBillingActorContext,
    rawFilter: unknown,
  ): Promise<
    SuperadminBillingInvoicesInvoiceListResponseDto | SuperadminBillingInvoicesRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.VIEW);
    const parsed = SuperadminBillingInvoicesFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }

    const [pageResult, summary] = await Promise.all([
      this.repository.listAsync({
        search: parsed.data.search,
        status: parsed.data.status,
        billingCycle: parsed.data.billingCycle,
        method: parsed.data.method,
        gateway: parsed.data.gateway,
        page: parsed.data.page,
        limit: parsed.data.limit,
      }),
      this.repository.computeSummaryAsync(),
    ]);

    const response = this.responseMapper.toListResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      summary,
    });

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }

  /** Returns active platform library tenants owned by the billing-invoices query boundary. */
  async listLibraries(
    actor: SuperadminBillingActorContext,
  ): Promise<{ success: true; data: readonly Record<string, unknown>[]; message: string }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.VIEW);
    const items = await this.repository.listLibrariesAsync();
    return { success: true, data: items, message: 'OK' };
  }
}
