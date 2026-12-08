// RESPONSIBILITY: Query & Command controllers for manager fines and payments (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_FINES_PAYMENTS_RATE_TIERS } from '../fines-payments-constants/manager-finance-fines-payments.constants.ts';
import type { ManagerFinanceFineDomain } from '../fines-payments-domain/manager-finance-fines-payments.domain.ts';
import {
  CollectManagerFineDto,
  ManagerFinesPaymentsQueryDto,
  WaiveManagerFineDto,
} from '../fines-payments-dto/manager-finance-fines-payments.dto.ts';
import { ManagerFinanceFinesPaymentsService } from '../fines-payments-services/manager-finance-fines-payments.service.ts';

@ApiTags('Manager Finance - Fines & Payments')
@Controller('api/v1/manager/finance/fines-payments')
export class ManagerFinanceFinesPaymentsQueryController {
  constructor(private readonly service: ManagerFinanceFinesPaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member fines and payment statuses' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listFines(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain[]>> {
    return this.service.listFines(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export fines ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Finance - Fines & Payments')
@Controller('api/v1/manager/finance/fines-payments')
export class ManagerFinanceFinesPaymentsCommandController {
  constructor(private readonly service: ManagerFinanceFinesPaymentsService) {}

  @Patch(':id/waive')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Waive a member fine partially or in full' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  waiveFine(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: WaiveManagerFineDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.waiveFine(gymId, id, dto);
  }

  @Post(':id/collect')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Collect a fine and link payment receipt' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  collectFine(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: CollectManagerFineDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.collectFine(gymId, id, dto);
  }
}
