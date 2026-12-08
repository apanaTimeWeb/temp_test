// RESPONSIBILITY: Query & Command controllers for manager fee collection (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_COLLECT_FEE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import type {
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

@ApiTags('Manager Finance - Collect Fee')
@Controller('api/v1/manager/finance/collect-fee')
export class ManagerFinanceCollectFeeQueryController {
  constructor(private readonly service: ManagerFinanceCollectFeeService) {}

  @Get('lookup')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Lookup students by name, phone, or smartId for fee collection' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  lookupStudents(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerCollectFeeLookupQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]>> {
    return this.service.lookupStudents(gymId, query);
  }

  @Get('student/:studentId/plan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active plan and pending due fee for a student' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getStudentPlan(
    @ManagerTenantId() gymId: string | undefined,
    @Param('studentId') studentId: string,
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    return this.service.getStudentPlan(gymId, studentId);
  }

  @Get('payment-modes')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List supported fee collection payment modes' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getPaymentModes(@ManagerTenantId() gymId: string | undefined): ApiSuccess<readonly string[]> {
    return this.service.getPaymentModes(gymId);
  }
}

@ApiTags('Manager Finance - Collect Fee')
@Controller('api/v1/manager/finance/collect-fee')
export class ManagerFinanceCollectFeeCommandController {
  constructor(private readonly service: ManagerFinanceCollectFeeService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Collect fee payment, issue receipt, and update member & subscription balances' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  collectFee(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerCollectFeeDto,
  ): Promise<ApiSuccess<ManagerCollectFeeReceiptDomain>> {
    return this.service.collectFee(gymId, dto);
  }
}
