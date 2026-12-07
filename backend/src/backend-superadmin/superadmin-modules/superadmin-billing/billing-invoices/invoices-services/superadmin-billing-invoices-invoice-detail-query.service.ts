import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '../invoices-constants/superadmin-billing-invoices-constants.ts';
import type { SuperadminBillingInvoicesInvoiceDetailResponseDto } from '../invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.ts';
import {
  SuperadminBillingInvoicesNotFoundException,
  SuperadminBillingInvoicesValidationException,
} from '../invoices-exceptions/superadmin-billing-invoices-exceptions.ts';
import { SuperadminBillingInvoicesResponseMapper } from '../invoices-mappers/superadmin-billing-invoices-response.mapper.ts';
import { SuperadminBillingInvoicesSearchRepository } from '../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import type { SuperadminBillingActorContext } from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesAuthorizationService } from './superadmin-billing-invoices-authorization.service.ts';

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

    const found = this.repository.findByIdOrNumber(invoiceId.trim());
    if (!found) {
      throw new SuperadminBillingInvoicesNotFoundException(invoiceId);
    }

    return this.responseMapper.toDetailResponse(found);
  }
}
