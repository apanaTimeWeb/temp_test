// RESPONSIBILITY: Use-case command service for updating branch operational status (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminBranchesOverviewCommandController -> SuperadminBranchesOverviewBranchStatusService -> SuperadminBranchesOverviewRuntimeRepository

import { HttpStatus, Injectable } from '@nestjs/common';

import { BranchStatusRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-status-request.dto.js';
import { mapBranchCommandResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type {
  BranchOperatingStatus,
  BranchOverviewDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

export interface BranchStatusWritePort {
  updateBranchStatus(
    actorId: string,
    branchId: string,
    status: BranchOperatingStatus,
    reason?: string,
    expectedRevision?: number,
  ): Promise<BranchOverviewDomainRecord>;
}

/**
 * superadmin-branches-overview-branch-status.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewBranchStatusService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly writer: BranchStatusWritePort,
  ) {}

  async execute(
    context: StandalonePlatformActorContext,
    branchId: string,
    payload: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(context);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(branchId)) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Valid branchId UUID is required.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const parsed = BranchStatusRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch status payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const updated = await this.writer.updateBranchStatus(
      context.actorId,
      branchId,
      parsed.data.status,
      parsed.data.reason,
      parsed.data.expectedRevision,
    );
    return mapBranchCommandResponse(updated, context.requestId, 'Branch status updated', HttpStatus.OK);
  }
}
