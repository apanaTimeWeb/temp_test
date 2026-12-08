// RESPONSIBILITY: Query & command controllers for finance payments (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_FINANCE_PAYMENTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';
import { AdminFinancePaymentCreateDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

@ApiTags('Admin Finance - Payments')
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsQueryController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'List member fee payments' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listPayments(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain[]>> {
    return this.service.listPayments(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Payments')
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsCommandController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Record a member fee payment' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPayment(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminFinancePaymentCreateDto,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    return this.service.createPayment(gymId, body);
  }

  @Patch(':id/reverse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Reverse a payment receipt' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  reversePayment(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    return this.service.reversePayment(gymId, id);
  }
}
