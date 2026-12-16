// RESPONSIBILITY: Use-case command service for updating branch details (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminBranchesOverviewCommandController -> SuperadminBranchesOverviewBranchUpdateService -> SuperadminBranchesOverviewRuntimeRepository

import { HttpStatus, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { mapBranchCommandResponse } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-mappers/superadmin-branches-overview-response.mapper.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

const BranchUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  state: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.INDIAN_STATES_AND_UTS).optional(),
  address: z.string().trim().max(300).optional(),
  pinCode: z.string().trim().max(20).optional(),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(24).optional(),
  email: z.string().trim().email().max(254).optional(),
  capacity: z.number().int().min(1).max(10000).optional(),
  workingHours: z.string().trim().max(120).optional(),
  weeklyHolidays: z.string().trim().max(120).optional(),
  allowedModules: z.union([z.record(z.string(), z.boolean()), z.array(z.string())]).optional(),
});

export interface BranchUpdateWritePort {
  updateBranch(
    actorId: string,
    branchId: string,
    payload: z.infer<typeof BranchUpdateSchema>,
  ): Promise<BranchOverviewDomainRecord>;
}

/**
 * superadmin-branches-overview-branch-update.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewBranchUpdateService {
  constructor(
    private readonly auth: SuperadminBranchesOverviewAuthorizationService,
    private readonly writer: BranchUpdateWritePort,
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
    const parsed = BranchUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Branch update payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const updated = await this.writer.updateBranch(context.actorId, branchId, parsed.data);
    return mapBranchCommandResponse(updated, context.requestId, 'Branch updated', HttpStatus.OK);
  }
}
