// RESPONSIBILITY: Query & Command controllers for manager fee collection (Rule 48).
// FLOW: HTTP request -> ManagerFinanceCollectFeeQueryController -> ManagerFinanceCollectFeeService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import { MANAGER_COLLECT_FEE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';

@ApiTags('Manager Finance - Collect Fee')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/collect-fee')
export class ManagerFinanceCollectFeeQueryController {
  constructor(private readonly service: ManagerFinanceCollectFeeService) {}

  @Get('lookup')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Lookup students by name, phone, or smartId for fee collection' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  lookupStudents(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerCollectFeeLookupQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]>> {
    return this.service.lookupStudents(libraryId, query);
  }

  @Get('student/:studentId/plan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active plan and pending due fee for a student' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getStudentPlan(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('studentId') studentId: string,
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    return this.service.getStudentPlan(libraryId, studentId);
  }

  @Get('payment-modes')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List supported fee collection payment modes' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getPaymentModes(@ManagerTenantId() libraryId: string | undefined): ApiSuccess<readonly string[]> {
    return this.service.getPaymentModes(libraryId);
  }
}
