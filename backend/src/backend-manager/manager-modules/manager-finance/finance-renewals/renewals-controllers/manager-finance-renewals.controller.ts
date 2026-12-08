// RESPONSIBILITY: Query & Command controllers for manager membership renewals (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_RENEWALS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import type {
  ManagerFinanceRenewalResultDomain,
  ManagerFinanceRenewalRowDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import {
  ManagerFinanceRenewalsListQueryDto,
  RenewManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

@ApiTags('Manager Finance - Renewals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsQueryController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List memberships due for renewal or already expired' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listRenewals(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalRowDomain[]>> {
    return this.service.listRenewals(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export upcoming and overdue renewals as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Finance - Renewals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsCommandController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Renew a member subscription, extend expiry, and issue payment receipt' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  renewMember(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: RenewManagerMemberDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalResultDomain>> {
    return this.service.renewMember(gymId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reminder')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Trigger and log a renewal reminder for a member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  sendReminder(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ memberId: string; sent: boolean }>> {
    return this.service.sendReminder(gymId, id);
  }
}
