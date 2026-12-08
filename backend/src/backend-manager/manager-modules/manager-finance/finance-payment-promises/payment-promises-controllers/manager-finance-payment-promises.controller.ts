// RESPONSIBILITY: Query & Command controllers for manager payment promises (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_PAYMENT_PROMISES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import type { ManagerFinancePaymentPromiseDomain } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import {
  CreateManagerPaymentPromiseDto,
  ManagerPaymentPromisesQueryDto,
  UpdateManagerPaymentPromiseDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';
import { ManagerFinancePaymentPromisesService } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises.service.js';

@ApiTags('Manager Finance - Payment Promises')
@Controller('api/v1/manager/finance/payment-promises')
export class ManagerFinancePaymentPromisesQueryController {
  constructor(private readonly service: ManagerFinancePaymentPromisesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member payment promises (PTPs)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listPromises(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain[]>> {
    return this.service.listPromises(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export payment promises ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Finance - Payment Promises')
@Controller('api/v1/manager/finance/payment-promises')
export class ManagerFinancePaymentPromisesCommandController {
  constructor(private readonly service: ManagerFinancePaymentPromisesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a payment promise for a member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createPromise(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerPaymentPromiseDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    return this.service.createPromise(gymId, dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update a payment promise expected date or amount' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updatePromise(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerPaymentPromiseDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    return this.service.updatePromise(gymId, id, dto);
  }

  @Post(':id/mark-paid')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark a payment promise fulfilled and record fee receipt' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  markPaid(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    return this.service.markPaid(gymId, id);
  }
}
