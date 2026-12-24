// RESPONSIBILITY: Application service for libraries-overview (library directory query): orchestrates CorePlatformRequestService, LibraryRuntime; owns no SQL (Rule 7).
// FLOW: LibraryDirectoryQueryController -> LibraryDirectoryQueryService -> CorePlatformRequestService | LibraryRuntime

// Verify the caller, consume the platform read rate limit and run the authorized directory query.

import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

import { uuid } from '@/core/database/database-policy.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import { parseLibraryDirectoryQuery, parseLibraryPlanDirectoryQuery } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-filter.dto.js';
import { toLibraryDirectoryRow } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-mappers/superadmin-libraries-overview-response.mapper.js';

import type { CorePlatformRequestService } from '@/core/http/services/core-platform-request.service.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { LibraryDirectoryRowDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-directory-response.dto.js';
import type { LibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';

export class LibraryDirectoryQueryService {
  constructor(
    private readonly requests: CorePlatformRequestService,
    private readonly runtime: LibraryRuntime,
  ) {}

  private async operations(authorization: unknown, peerIp: unknown, requestId: string) {
    const caller = await this.requests.authenticate(authorization, peerIp, requestId, 'read');
    return this.runtime.forRequest({ token: caller.accessToken, requestId, ipAddress: caller.ipAddress });
  }

  /** Read active SaaS plan catalog with live Admin/Manager module entitlement previews for onboarding. */
  async planOptions(authorization: unknown, peerIp: unknown, requestId: string) {
    const operations = await this.operations(authorization, peerIp, requestId);
    const data = await operations.listPlanOptions();
    return { success: true, message: 'Library plan options retrieved', requestId, data };
  }

  /** Validate an optional SaaS promo code against the selected onboarding plan and billing cycle. */
  async validatePromotion(
    authorization: unknown,
    peerIp: unknown,
    requestId: string,
    code?: string,
    planId?: string,
    billingCycle?: string,
  ) {
    const operations = await this.operations(authorization, peerIp, requestId);
    const cleanCycle = billingCycle?.trim().toUpperCase() || 'MONTHLY';
    if (cleanCycle !== 'MONTHLY' && cleanCycle !== 'HALF_YEARLY' && cleanCycle !== 'YEARLY') {
      throw new BadRequestException('VALIDATION.DTO.FAILED');
    }
    if (!code?.trim() || !planId || !uuid(planId)) {
      throw new BadRequestException('VALIDATION.DTO.FAILED');
    }
    const data = await operations.validatePromotion(code, planId.toLowerCase(), cleanCycle);
    return { success: true, message: 'Promotion validated for onboarding plan', requestId, data };
  }

  /** Read plan metadata through the separately authorized subscription projection. */
  async plans(authorization: unknown, peerIp: unknown, requestId: string, query: unknown) {
    const operations = await this.operations(authorization, peerIp, requestId);
    const { page, limit, filter } = parseLibraryPlanDirectoryQuery(query);
    const result = await operations.listEnriched(page, limit, filter);
    const data = result.items.map(row => ({
      ...toLibraryDirectoryRow(row),
      plan: row.plan && {
        id: row.plan.id, name: row.plan.name, tier: row.plan.tier,
        subscriptionStatus: row.plan.subscriptionStatus, retired: row.plan.retired,
      },
      location: row.location,
      joinedAt: row.joinedAt,
      nextRenewal: row.nextRenewal,
      owner: row.owner,
      email: row.email,
      phone: row.phone,
      gstNumber: row.gstNumber,
      branches: row.branches,
      students: row.students,
      revenue: row.revenue,
    }));
    return { success: true, message: 'Library plans retrieved', requestId, data, meta: buildPaginationMeta(result.total, page, limit) };
  }

  /** Return audited organization contact & registration fields consumed by the library panel. */
  async organization(authorization: unknown, peerIp: unknown, requestId: string, id: string) {
    const operations = await this.operations(authorization, peerIp, requestId);
    if (!uuid(id)) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const row = await operations.readOrganization(id);
    if (!row) throw new NotFoundException('LIBRARY.RESOURCE.NOT_FOUND');
    const org = row.organization;
    const data = {
      id: row.id,
      revision: row.revision,
      owner: org.ownerName,
      email: org.contactEmail,
      phone: org.contactPhone,
      gstNumber: org.taxRegistrationNumber ?? null,
      legalBusinessName: org.legalBusinessName,
      address: org.address,
      state: org.state,
      postalCode: org.postalCode,
      countryCode: org.countryCode,
      timezone: org.timezone,
      taxRegistrationNumber: org.taxRegistrationNumber,
      websiteUrl: org.websiteUrl,
    };
    return { success: true, message: 'Library organization retrieved', requestId, data };
  }

  /** Read a numbered page in platform scope using the verified bearer identity. */
  async list(authorization: unknown, peerIp: unknown, requestId: string, query: unknown): Promise<ApiSuccess<readonly LibraryDirectoryRowDto[]>> {
    const operations = await this.operations(authorization, peerIp, requestId);
    const { page, limit, search, planTier, status } = parseLibraryDirectoryQuery(query);
    const hasFilter = Boolean(search || planTier || status);
    const result = hasFilter
      ? await operations.listEnriched(page, limit, {
          search: search ?? '',
          planTier: planTier ?? null,
          status: status ?? null,
          includeOwner: false,
        })
      : await operations.list(page, limit);
    return {
      success: true,
      message: 'Library directory retrieved',
      requestId,
      data: result.items.map(toLibraryDirectoryRow),
      meta: buildPaginationMeta(result.total, result.page, result.limit),
    };
  }
}
