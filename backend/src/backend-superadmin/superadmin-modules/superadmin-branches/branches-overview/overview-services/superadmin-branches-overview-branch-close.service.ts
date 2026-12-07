// RESPONSIBILITY: Use-case command service for safe branch closure (0 books, 0 dues) (Rule 1, Rule 36, Rule 103).
// FLOW: CommandController -> superadmin-branches-overview-branch-close.service.ts -> SafetyCheck + WritePort.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { BranchCloseRequestSchema } from '../overview-dto/superadmin-branches-overview-branch-close-request.dto.ts';
import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import type { SuperadminBranchesOverviewCommandResponseDto } from '../overview-dto/superadmin-branches-overview-command-response.dto.ts';
import { mapBranchCommandResponse } from '../overview-mappers/superadmin-branches-overview-response.mapper.ts';
import { SuperadminBranchesOverviewAuthorizationService } from './superadmin-branches-overview-authorization.service.ts';
import {
  BranchCloseSafetyException,
  SuperadminBranchesOverviewException,
} from '../overview-exceptions/superadmin-branches-overview-exceptions.ts';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-branches-overview-constants.ts';

export interface BranchCloseWritePort {
  closeBranch(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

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
    if (parsed.data.outstandingBooks > 0 || parsed.data.memberDuesMinor > 0) {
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
