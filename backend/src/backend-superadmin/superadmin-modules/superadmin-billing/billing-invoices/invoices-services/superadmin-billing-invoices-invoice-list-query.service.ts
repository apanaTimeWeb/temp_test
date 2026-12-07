import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '../invoices-constants/superadmin-billing-invoices-constants.ts';
import { SuperadminBillingInvoicesFilterSchema } from '../invoices-dto/superadmin-billing-invoices-filter.dto.ts';
import type { SuperadminBillingInvoicesInvoiceListResponseDto } from '../invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.ts';
import { SuperadminBillingInvoicesValidationException } from '../invoices-exceptions/superadmin-billing-invoices-exceptions.ts';
import {
  SuperadminBillingInvoicesRagMapper,
  type SuperadminBillingInvoicesRagDocument,
} from '../invoices-mappers/superadmin-billing-invoices-rag.mapper.ts';
import { SuperadminBillingInvoicesResponseMapper } from '../invoices-mappers/superadmin-billing-invoices-response.mapper.ts';
import { SuperadminBillingInvoicesSearchRepository } from '../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import type { SuperadminBillingActorContext } from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesAuthorizationService } from './superadmin-billing-invoices-authorization.service.ts';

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
      throw new SuperadminBillingInvoicesValidationException(parsed.error.message);
    }

    const pageResult = this.repository.list({
      search: parsed.data.search,
      status: parsed.data.status,
      billingCycle: parsed.data.billingCycle,
      gateway: parsed.data.gateway,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });

    const response = this.responseMapper.toListResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItemsForSummary: this.repository.all(),
    });

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
