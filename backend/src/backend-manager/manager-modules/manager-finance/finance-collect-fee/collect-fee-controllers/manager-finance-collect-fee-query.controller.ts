// RESPONSIBILITY: Query & Command controllers for manager fee collection (Rule 48).
// FLOW: HTTP request -> ManagerFinanceCollectFeeQueryController -> ManagerFinanceCollectFeeService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import { MANAGER_COLLECT_FEE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerCollectFeeLookupQueryDto,
  ManagerCollectFeeValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';

@ApiTags('Manager Finance - Collect Fee')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/collect-fee')
export class ManagerFinanceCollectFeeQueryController {
  constructor(private readonly service: ManagerFinanceCollectFeeService) {}

  @Get('lookup')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Lookup students by name, phone, or smartId for fee collection' })
  async lookupStudents(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerCollectFeeLookupQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]> | unknown> {
    const res = await this.service.lookupStudents(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerFinanceCollectFeeListToRag(res.data);
    }
    return res;
  }

  @Get('student/:studentId/plan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active plan and pending due fee for a student' })
  getStudentPlan(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('studentId', new ParseUUIDPipe({ version: '4' })) studentId: string,
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    return this.service.getStudentPlan(libraryId, studentId);
  }

  @Get('payment-modes')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List supported fee collection payment modes' })
  getPaymentModes(@ManagerTenantId() libraryId: string | undefined): ApiSuccess<readonly string[]> {
    return this.service.getPaymentModes(libraryId);
  }

  @Get('coupons/validate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Validate an active discount coupon for the selected library/branch and fee amount' })
  validateCoupon(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerCollectFeeValidateCouponQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeCouponValidationDomain>> {
    return this.service.validateCoupon(libraryId, query);
  }
}
