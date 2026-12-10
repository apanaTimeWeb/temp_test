// RESPONSIBILITY: Query & Command controllers for manager lockers management (Rule 48).
// FLOW: HTTP request -> ManagerLockersManagementQueryController -> ManagerLockersManagementService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';
import { MANAGER_LOCKERS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  AllotManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';

@ApiTags('Manager Lockers - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementQueryController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List lockers matrix with occupant, key number, and lost-key status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listLockers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]>> {
    return this.service.listLockers(libraryId, query);
  }
}
