// RESPONSIBILITY: Use-case query service for branch directory reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: QueryController -> superadmin-branches-overview-branch-directory-query.service.ts -> ReadPort + ResponseMapper.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePaginationMeta, StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import { BranchDirectoryFilterSchema } from '../overview-dto/superadmin-branches-overview-filter.dto.ts';
import type { SuperadminBranchesOverviewBranchDirectoryResponseDto } from '../overview-dto/superadmin-branches-overview-branch-directory-response.dto.ts';
import { mapBranchDirectoryResponse } from '../overview-mappers/superadmin-branches-overview-response.mapper.ts';
import { mapBranchesOverviewToRagMarkdown } from '../overview-mappers/superadmin-branches-overview-rag.mapper.ts';
import { SuperadminBranchesOverviewAuthorizationService } from './superadmin-branches-overview-authorization.service.ts';
import { SuperadminBranchesOverviewException } from '../overview-exceptions/superadmin-branches-overview-exceptions.ts';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-branches-overview-constants.ts';

export interface BranchDirectoryReadPort {
  listBranches(filter: unknown): Promise<{ readonly items: readonly BranchOverviewDomainRecord[]; readonly meta: StandalonePaginationMeta }>;
}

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
