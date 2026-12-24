// RESPONSIBILITY: Use-case command service for safe branch closure (0 books, 0 dues) (Rule 1, Rule 36, Rule 103).
// FLOW: SuperadminBranchesOverviewCommandController | SuperadminBranchesOverviewRuntimeRepository -> SuperadminBranchesOverviewBranchCloseService -> SuperadminBranchesOverviewAuthorizationService | BranchCloseWritePort

import { Injectable, HttpStatus } from '@nestjs/common';

import { BranchCloseRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-close-request.dto.js';
import { mapBranchCommandResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import {
  BranchCloseSafetyException,
  SuperadminBranchesOverviewException,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

export interface BranchCloseWritePort {
  closeBranch(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

/**
 * superadmin-branches-overview-branch-close.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewBranchCloseService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly writer: BranchCloseWritePort,
  ) {}

  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = BranchCloseRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch closure payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!parsed.data.forceOverride && (parsed.data.outstandingBooks > 0 || parsed.data.memberDuesMinor > 0)) {
      throw new BranchCloseSafetyException(
        parsed.data.branchId,
        parsed.data.outstandingBooks,
        String(parsed.data.memberDuesMinor),
      );
    }
    const closed = await this.writer.closeBranch(context.actorId, idempotencyKey, parsed.data);
    return mapBranchCommandResponse(closed, context.requestId, 'Branch closed safely', HttpStatus.OK);
  }
}
