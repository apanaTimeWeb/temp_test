// RESPONSIBILITY: Application service for billing-invoices (invoice detail query): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesOrchestratorService | SuperadminBillingInvoicesQueryController -> SuperadminBillingInvoicesInvoiceDetailQueryService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | SuperadminBillingInvoicesResponseMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import {
  SuperadminBillingInvoicesNotFoundException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';

import type { SuperadminBillingInvoicesInvoiceDetailResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-invoice-detail-query.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesInvoiceDetailQueryService {
  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    private readonly responseMapper: SuperadminBillingInvoicesResponseMapper,
  ) {}

  async execute(
    actor: SuperadminBillingActorContext,
    invoiceId: string,
  ): Promise<SuperadminBillingInvoicesInvoiceDetailResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.DETAIL);
    if (!invoiceId || invoiceId.trim().length === 0) {
      throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.ID_REQUIRED');
    }

    const found = await this.repository.findByIdOrNumberAsync(invoiceId.trim());
    if (!found) {
      throw new SuperadminBillingInvoicesNotFoundException(invoiceId);
    }

    return this.responseMapper.toDetailResponse(found);
  }
}
