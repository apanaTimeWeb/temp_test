// RESPONSIBILITY: Command controller for manager member subscriptions (Rule 48).
// FLOW: HTTP request -> ManagerFinanceSubscriptionsCommandController -> ManagerFinanceSubscriptionsService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_SUBSCRIPTIONS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  CancelManagerSubscriptionDto,
  RenewManagerSubscriptionDto,
  UpgradeManagerSubscriptionDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';
import { ManagerFinanceSubscriptionsService } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';

@ApiTags('Manager Finance - Subscriptions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/subscriptions')
export class ManagerFinanceSubscriptionsCommandController {
  constructor(private readonly service: ManagerFinanceSubscriptionsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Cancel an active member subscription' })
  cancelSubscription(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() _dto: CancelManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.cancelSubscription(libraryId, id);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Renew a member subscription and record payment receipt' })
  renewSubscription(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: RenewManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.renewSubscription(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/upgrade')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Upgrade member subscription plan/shift with pro-rata billing' })
  upgradeSubscription(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpgradeManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.upgradeSubscription(libraryId, id, dto);
  }
}
