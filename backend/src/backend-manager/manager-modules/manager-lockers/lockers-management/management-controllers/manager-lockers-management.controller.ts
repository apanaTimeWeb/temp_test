// RESPONSIBILITY: Query & Command controllers for manager lockers management (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_LOCKERS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import {
  AllotManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

@ApiTags('Manager Lockers - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementQueryController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List lockers matrix with occupant, key number, and lost-key status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listLockers(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]>> {
    return this.service.listLockers(gymId, query);
  }
}

@ApiTags('Manager Lockers - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementCommandController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':lockerId/allot')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allot an available locker to a member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  allotLocker(
    @ManagerTenantId() gymId: string | undefined,
    @Param('lockerId') lockerId: string,
    @Body() dto: AllotManagerLockerDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.allotLocker(gymId, lockerId, dto);
  }

  @Patch(':lockerId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release an occupied locker back to available inventory' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  releaseLocker(
    @ManagerTenantId() gymId: string | undefined,
    @Param('lockerId') lockerId: string,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.releaseLocker(gymId, lockerId);
  }

  @Patch(':lockerId/report-lost-key')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report a lost locker key and create an optional fine for the occupant' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  reportLostKey(
    @ManagerTenantId() gymId: string | undefined,
    @Param('lockerId') lockerId: string,
    @Body() dto: ReportLostLockerKeyDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.reportLostKey(gymId, lockerId, dto);
  }
}
