// RESPONSIBILITY: Query & command controllers for auto-suspend (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Put, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';

@ApiTags('Admin Finance - Auto Suspend')
@Controller('api/v1/admin/finance/auto-suspend')
export class AdminFinanceAutoSuspendQueryController {
  constructor(private readonly service: AdminFinanceAutoSuspendService) {}

  @Get('rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'List branch auto-suspend policies' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listRules(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain[]>> {
    return this.service.listRules(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Auto Suspend')
@Controller('api/v1/admin/finance/auto-suspend')
export class AdminFinanceAutoSuspendCommandController {
  constructor(private readonly service: AdminFinanceAutoSuspendService) {}

  @Put('rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Update branch auto-suspend policy' })
  @ApiHeader({ name: 'x-library-id', required: true })
  upsertRule(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminFinanceAutoSuspendUpsertDto,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain>> {
    return this.service.upsertRule(gymId, body);
  }

  @Post('execute/:branchId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Execute auto-suspend rule for a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  executeRun(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('branchId') branchId: string,
  ): Promise<ApiSuccess<{ suspendedCount: number }>> {
    return this.service.executeRun(gymId, branchId);
  }
}
