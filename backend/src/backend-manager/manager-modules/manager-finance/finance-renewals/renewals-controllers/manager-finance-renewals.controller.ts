// RESPONSIBILITY: Query & Command controllers for manager membership renewals (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_RENEWALS_RATE_TIERS } from '../renewals-constants/manager-finance-renewals.constants.ts';
import type {
  ManagerFinanceRenewalResultDomain,
  ManagerFinanceRenewalRowDomain,
} from '../renewals-domain/manager-finance-renewals.domain.ts';
import {
  ManagerFinanceRenewalsListQueryDto,
  RenewManagerMemberDto,
} from '../renewals-dto/manager-finance-renewals.dto.ts';
import { ManagerFinanceRenewalsService } from '../renewals-services/manager-finance-renewals.service.ts';

@ApiTags('Manager Finance - Renewals')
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
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsCommandController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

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
