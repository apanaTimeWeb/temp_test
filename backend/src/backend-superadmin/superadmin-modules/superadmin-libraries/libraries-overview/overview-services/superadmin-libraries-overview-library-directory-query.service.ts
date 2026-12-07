// Verify the caller, consume the platform read rate limit and run the authorized directory query.
import { uuid } from '../../../../../core/database/database-policy.ts';
import type { CorePlatformRequestService } from '../../../../../core/http/services/core-platform-request.service.ts';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { buildPaginationMeta } from '../../../../../core/utils/pagination.utils.ts';
import { parseLibraryDirectoryQuery, parseLibraryPlanDirectoryQuery } from '../overview-dto/superadmin-libraries-overview-filter.dto.ts';
import type { LibraryDirectoryRowDto } from '../overview-dto/superadmin-libraries-overview-library-directory-response.dto.ts';
import { toLibraryDirectoryRow } from '../overview-mappers/superadmin-libraries-overview-response.mapper.ts';
import type { LibraryRuntime } from './superadmin-libraries-overview-runtime.factory.ts';

export class LibraryDirectoryQueryService {
  constructor(
    private readonly requests: CorePlatformRequestService,
    private readonly runtime: LibraryRuntime,
  ) {}

  private async operations(authorization: unknown, peerIp: unknown, requestId: string) {
    const caller = await this.requests.authenticate(authorization, peerIp, requestId, 'read');
    return this.runtime.forRequest({ token: caller.accessToken, requestId, ipAddress: caller.ipAddress });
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
    }));
    return { success: true, message: 'Library plans retrieved', requestId, data, meta: buildPaginationMeta(result.total, page, limit) };
  }

  /** Return only the owner fields consumed by the library panel after an audited read. */
  async organization(authorization: unknown, peerIp: unknown, requestId: string, id: string) {
    const operations = await this.operations(authorization, peerIp, requestId);
    if (!uuid(id)) throw new Error('VALIDATION.DTO.FAILED');
    const row = await operations.readOrganization(id);
    if (!row) throw new Error('LIBRARY.RESOURCE.NOT_FOUND');
    const { ownerName, contactEmail, contactPhone, taxRegistrationNumber } = row.organization;
    const data = { id: row.id, revision: row.revision, owner: ownerName, email: contactEmail, phone: contactPhone, gstNumber: row.organization.countryCode === 'IN' ? taxRegistrationNumber : null };
    return { success: true, message: 'Library organization retrieved', requestId, data };
  }

  /** Read a numbered page in platform scope using the verified bearer identity. */
  async list(authorization: unknown, peerIp: unknown, requestId: string, query: unknown): Promise<ApiSuccess<readonly LibraryDirectoryRowDto[]>> {
    const operations = await this.operations(authorization, peerIp, requestId);
    const { page, limit } = parseLibraryDirectoryQuery(query);
    const result = await operations.list(page, limit);
    return {
      success: true,
      message: 'Library directory retrieved',
      requestId,
      data: result.items.map(toLibraryDirectoryRow),
      meta: buildPaginationMeta(result.total, result.page, result.limit),
    };
  }
}
