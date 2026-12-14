// RESPONSIBILITY: Command controller for manager lockers management (Rule 48).
// FLOW: HTTP request -> ManagerLockersManagementCommandController -> ManagerLockersManagementService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_LOCKERS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  AllotManagerLockerDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';

@ApiTags('Manager Lockers - Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementCommandController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':lockerId/allot')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allot an available locker to a member' })
  allotLocker(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe({ version: '4' })) lockerId: string,
    @Body() dto: AllotManagerLockerDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.allotLocker(libraryId, lockerId, dto);
  }

  @Patch(':lockerId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release an occupied locker back to available inventory' })
  releaseLocker(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe({ version: '4' })) lockerId: string,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.releaseLocker(libraryId, lockerId);
  }

  @Patch(':lockerId/report-lost-key')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report a lost locker key and create an optional fine for the occupant' })
  reportLostKey(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe({ version: '4' })) lockerId: string,
    @Body() dto: ReportLostLockerKeyDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.reportLostKey(libraryId, lockerId, dto);
  }
}
