// RESPONSIBILITY: Query & Command controllers for manager new member admission (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '../new-admission-constants/manager-members-new-admission.constants.ts';
import type {
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '../new-admission-domain/manager-members-new-admission.domain.ts';
import {
  CreateManagerNewAdmissionDto,
  ManagerNewAdmissionOptionsQueryDto,
} from '../new-admission-dto/manager-members-new-admission.dto.ts';
import { ManagerMembersNewAdmissionService } from '../new-admission-services/manager-members-new-admission.service.ts';

@ApiTags('Manager Members - New Admission')
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionQueryController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get admission dropdown options (plans, shifts, available seats, available lockers)' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  getOptions(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerNewAdmissionOptionsQueryDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain>> {
    return this.service.getOptions(gymId, query.branchId);
  }
}

@ApiTags('Manager Members - New Admission')
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionCommandController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Admit a new member with seat/locker allocation, subscription, and initial payment' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  admitMember(
    @Headers('x-gym-id') gymId: string | undefined,
    @Body() dto: CreateManagerNewAdmissionDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    return this.service.admitMember(gymId, dto);
  }
}
