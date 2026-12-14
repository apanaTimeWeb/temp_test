// RESPONSIBILITY: Query service for branches-overview library tenant lookup with authorization enforcement.
// FLOW: SuperadminBranchesOverviewQueryController -> SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewSearchRepository

import { HttpStatus, Injectable } from '@nestjs/common';

import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-search.repository.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { SuperadminBranchesOverviewLibraryLookupResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-library-lookup-response.dto.js';

@Injectable()
export class SuperadminBranchesOverviewLibraryLookupQueryService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly searchRepo: SuperadminBranchesOverviewSearchRepository,
  ) {}

  /** Returns active libraries with plan quotas and current branch counts for branch creation/filtering. */
  async listLibraries(
    context: StandalonePlatformActorContext,
  ): Promise<SuperadminBranchesOverviewLibraryLookupResponseDto> {
    this.auth.assertAuthorized(context);
    const data = await this.searchRepo.listLibraryLookup();
    return {
      success: true,
      message: 'OK',
      data,
      requestId: context.requestId,
      statusCode: HttpStatus.OK,
    };
  }
}
