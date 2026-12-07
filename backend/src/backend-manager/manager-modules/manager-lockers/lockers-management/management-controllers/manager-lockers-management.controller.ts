// RESPONSIBILITY: Query & Command controllers for manager lockers management (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { MANAGER_LOCKERS_RATE_TIERS } from '../management-constants/manager-lockers-management.constants.ts';
import type { ManagerLockerItemDomain } from '../management-domain/manager-lockers-management.domain.ts';
import {
  AllotManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '../management-dto/manager-lockers-management.dto.ts';
import { ManagerLockersManagementService } from '../management-services/manager-lockers-management.service.ts';

@ApiTags('Manager Lockers - Management')
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementQueryController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List lockers matrix with occupant, key number, and lost-key status' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  listLockers(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]>> {
    return this.service.listLockers(gymId, query);
  }
}

@ApiTags('Manager Lockers - Management')
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementCommandController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @Post(':lockerId/allot')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allot an available locker to a member' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  allotLocker(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('lockerId') lockerId: string,
    @Body() dto: AllotManagerLockerDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.allotLocker(gymId, lockerId, dto);
  }

  @Patch(':lockerId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release an occupied locker back to available inventory' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  releaseLocker(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('lockerId') lockerId: string,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.releaseLocker(gymId, lockerId);
  }

  @Patch(':lockerId/report-lost-key')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report a lost locker key and create an optional fine for the occupant' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  reportLostKey(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('lockerId') lockerId: string,
    @Body() dto: ReportLostLockerKeyDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.reportLostKey(gymId, lockerId, dto);
  }
}
