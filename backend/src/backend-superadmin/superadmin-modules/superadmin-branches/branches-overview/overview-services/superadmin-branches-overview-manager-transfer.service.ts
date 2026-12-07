// RESPONSIBILITY: Use-case command service for audited branch manager transfer (Rule 1, Rule 30, Rule 103).
// FLOW: CommandController -> superadmin-branches-overview-manager-transfer.service.ts -> WritePort.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { ManagerTransferRequestSchema } from '../overview-dto/superadmin-branches-overview-manager-transfer-request.dto.ts';
import type { BranchOverviewDomainRecord } from '../overview-types/superadmin-branches-overview-types.ts';
import type { SuperadminBranchesOverviewCommandResponseDto } from '../overview-dto/superadmin-branches-overview-command-response.dto.ts';
import { mapBranchCommandResponse } from '../overview-mappers/superadmin-branches-overview-response.mapper.ts';
import { SuperadminBranchesOverviewAuthorizationService } from './superadmin-branches-overview-authorization.service.ts';
import { SuperadminBranchesOverviewException } from '../overview-exceptions/superadmin-branches-overview-exceptions.ts';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-branches-overview-constants.ts';

export interface ManagerTransferWritePort {
  transferManager(actorId: string, idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord>;
}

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
