// RESPONSIBILITY: Query & Command controllers for manager member subscriptions (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_SUBSCRIPTIONS_RATE_TIERS } from '../subscriptions-constants/manager-finance-subscriptions.constants.ts';
import type { ManagerFinanceSubscriptionDomain } from '../subscriptions-domain/manager-finance-subscriptions.domain.ts';
import {
  CancelManagerSubscriptionDto,
  ManagerFinanceSubscriptionsQueryDto,
} from '../subscriptions-dto/manager-finance-subscriptions.dto.ts';
import { ManagerFinanceSubscriptionsService } from '../subscriptions-services/manager-finance-subscriptions.service.ts';

@ApiTags('Manager Finance - Subscriptions')
@Controller('api/v1/manager/finance/subscriptions')
export class ManagerFinanceSubscriptionsQueryController {
  constructor(private readonly service: ManagerFinanceSubscriptionsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member subscription records' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listSubscriptions(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain[]>> {
    return this.service.listSubscriptions(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export member subscriptions as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single member subscription detail' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSubscriptionById(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.getSubscriptionById(gymId, id);
  }
}

@ApiTags('Manager Finance - Subscriptions')
@Controller('api/v1/manager/finance/subscriptions')
export class ManagerFinanceSubscriptionsCommandController {
  constructor(private readonly service: ManagerFinanceSubscriptionsService) {}

  @Patch(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Cancel an active member subscription' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  cancelSubscription(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() _dto: CancelManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.cancelSubscription(gymId, id);
  }
}
