// RESPONSIBILITY: Use-case command service for audited branch manager transfer (Rule 1, Rule 30, Rule 103).
// FLOW: SuperadminBranchesOverviewCommandController | SuperadminBranchesOverviewRuntimeRepository -> SuperadminBranchesOverviewManagerTransferService -> SuperadminBranchesOverviewAuthorizationService | ManagerTransferWritePort

import { Injectable, HttpStatus } from '@nestjs/common';

import { ManagerTransferRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-manager-transfer-request.dto.js';
import { mapBranchCommandResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

export interface ManagerTransferWritePort {
  transferManager(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

/**
 * superadmin-branches-overview-manager-transfer.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewManagerTransferService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly writer: ManagerTransferWritePort,
  ) {}

  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = ManagerTransferRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Manager transfer payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const updated = await this.writer.transferManager(context.actorId, idempotencyKey, parsed.data);
    return mapBranchCommandResponse(updated, context.requestId, 'Manager transferred', HttpStatus.OK);
  }
}
