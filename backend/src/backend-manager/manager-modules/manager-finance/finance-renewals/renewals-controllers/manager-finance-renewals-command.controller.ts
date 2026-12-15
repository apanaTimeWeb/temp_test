// RESPONSIBILITY: Command controller for manager membership renewals (Rule 48).
// FLOW: HTTP request -> ManagerFinanceRenewalsCommandController -> ManagerFinanceRenewalsService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_RENEWALS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { RenewManagerMemberDto } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';

@ApiTags('Manager Finance - Renewals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsCommandController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Renew a member subscription, extend expiry, and issue payment receipt' })
  renewMember(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: RenewManagerMemberDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalResultDomain>> {
    return this.service.renewMember(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('release-seats/auto')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release seats for all members overdue beyond the 3-day grace period' })
  autoReleaseSeats(
    @ManagerTenantId() libraryId: string | undefined,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    return this.service.autoReleaseSeats(libraryId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/release-seat')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release seat assigned to an overdue member' })
  releaseSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    return this.service.releaseSeat(libraryId, id);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reminder')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Trigger and log a renewal reminder for a member' })
  sendReminder(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ memberId: string; sent: boolean }>> {
    return this.service.sendReminder(libraryId, id);
  }
}
