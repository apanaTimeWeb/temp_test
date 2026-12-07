// RESPONSIBILITY: Use-case command service for creating a library branch (Rule 1, Rule 48, Rule 103).
// FLOW: CommandController -> superadmin-branches-overview-branch-create.service.ts -> WritePort.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { BranchCreateRequestSchema } from '../overview-dto/superadmin-branches-overview-branch-create-request.dto.ts';
import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import type { SuperadminBranchesOverviewCommandResponseDto } from '../overview-dto/superadmin-branches-overview-command-response.dto.ts';
import { mapBranchCommandResponse } from '../overview-mappers/superadmin-branches-overview-response.mapper.ts';
import { SuperadminBranchesOverviewAuthorizationService } from './superadmin-branches-overview-authorization.service.ts';
import { SuperadminBranchesOverviewException } from '../overview-exceptions/superadmin-branches-overview-exceptions.ts';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-branches-overview-constants.ts';

export interface BranchCreateWritePort {
  createBranch(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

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
