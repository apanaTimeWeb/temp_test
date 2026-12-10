// RESPONSIBILITY: Use-case query service for branch directory reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: SuperadminBranchesOverviewQueryController | SuperadminBranchesOverviewRuntimeRepository -> SuperadminBranchesOverviewBranchDirectoryQueryService -> SuperadminBranchesOverviewAuthorizationService | BranchDirectoryReadPort

import { Injectable, HttpStatus } from '@nestjs/common';

import { BranchDirectoryFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-filter.dto.js';
import { mapBranchDirectoryResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { mapBranchesOverviewToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-rag.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePaginationMeta, StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewBranchDirectoryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-directory-response.dto.js';

export interface BranchDirectoryReadPort {
  listBranches(filter: unknown): Promise<{ readonly items: readonly BranchOverviewDomainRecord[]; readonly meta: StandalonePaginationMeta }>;
}

/**
 * superadmin-branches-overview-branch-directory-query.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewBranchDirectoryQueryService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly reader: BranchDirectoryReadPort,
  ) {}

  async listJson(
    context: StandalonePlatformActorContext,
    query: unknown,
  ): Promise<SuperadminBranchesOverviewBranchDirectoryResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = BranchDirectoryFilterSchema.safeParse(query ?? {});
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch directory filter query failed validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const page = await this.reader.listBranches(parsed.data);
    return mapBranchDirectoryResponse(page.items, page.meta, context.requestId);
  }

  /**
   * @description Executes listRag operation.
   * @returns Promise resolving to the operation result.
   */
  async listRag(context: StandalonePlatformActorContext, query: unknown): Promise<string> {
    this.auth.assertAuthorized(context);
    const parsed = BranchDirectoryFilterSchema.safeParse(query ?? {});
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch directory filter query failed validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const page = await this.reader.listBranches(parsed.data);
    return mapBranchesOverviewToRagMarkdown(page.items);
  }
}
