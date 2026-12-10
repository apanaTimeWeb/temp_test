// RESPONSIBILITY: Query & Command controllers for manager member subscriptions (Rule 48).
// FLOW: HTTP request -> ManagerFinanceSubscriptionsQueryController -> ManagerFinanceSubscriptionsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceSubscriptionsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions-rag.mapper.js';
import { MANAGER_SUBSCRIPTIONS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  CancelManagerSubscriptionDto,
  ManagerFinanceSubscriptionsQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';
import { ManagerFinanceSubscriptionsService } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';

@ApiTags('Manager Finance - Subscriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/subscriptions')
export class ManagerFinanceSubscriptionsQueryController {
  constructor(private readonly service: ManagerFinanceSubscriptionsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member subscription records' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listSubscriptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain[]>> {
    return this.service.listSubscriptions(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export member subscriptions as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single member subscription detail' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSubscriptionById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.getSubscriptionById(libraryId, id);
  }
}
