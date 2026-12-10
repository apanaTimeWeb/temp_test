// RESPONSIBILITY: Use-case command service for creating a library branch (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminBranchesOverviewCommandController | SuperadminBranchesOverviewRuntimeRepository -> SuperadminBranchesOverviewBranchCreateService -> SuperadminBranchesOverviewAuthorizationService | BranchCreateWritePort

import { Injectable, HttpStatus } from '@nestjs/common';

import { BranchCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-branch-create-request.dto.js';
import { mapBranchCommandResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

export interface BranchCreateWritePort {
  createBranch(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

/**
 * superadmin-branches-overview-branch-create.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewBranchCreateService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly writer: BranchCreateWritePort,
  ) {}

  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = BranchCreateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch creation payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const created = await this.writer.createBranch(context.actorId, idempotencyKey, parsed.data);
    return mapBranchCommandResponse(created, context.requestId, 'Branch created', HttpStatus.CREATED);
  }
}
