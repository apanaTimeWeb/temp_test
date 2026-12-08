// RESPONSIBILITY: Query & command controllers for finance refunds (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_FINANCE_REFUNDS_RATE_TIER } from '../refunds-constants/admin-finance-refunds.constants.ts';
import type { AdminFinanceRefundDomain } from '../refunds-domain/admin-finance-refunds.domain.ts';
import { AdminFinanceRefundCreateDto, AdminFinanceRefundStatusDto } from '../refunds-dto/admin-finance-refunds.dto.ts';
import { AdminFinanceRefundsService } from '../refunds-services/admin-finance-refunds.service.ts';

@ApiTags('Admin Finance - Refunds')
@Controller('api/v1/admin/finance/refunds')
export class AdminFinanceRefundsQueryController {
  constructor(private readonly service: AdminFinanceRefundsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'List member refunds' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listRefunds(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain[]>> {
    return this.service.listRefunds(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Refunds')
@Controller('api/v1/admin/finance/refunds')
export class AdminFinanceRefundsCommandController {
  constructor(private readonly service: AdminFinanceRefundsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'Create a refund request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createRefund(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminFinanceRefundCreateDto,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    return this.service.createRefund(gymId, body);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'Approve, disburse, or reject a refund' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceRefundStatusDto,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
