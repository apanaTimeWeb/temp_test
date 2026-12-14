// RESPONSIBILITY: Query controller for manager security deposits (Rule 48).
// FLOW: HTTP request -> ManagerFinanceSecurityDepositsQueryController -> ManagerFinanceSecurityDepositsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';
import { MANAGER_SECURITY_DEPOSITS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import { ManagerSecurityDepositsQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';

@ApiTags('Manager Finance - Security Deposits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsQueryController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member security deposits and refund balances' })
  async listDeposits(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain[]>> {
    const result = await this.service.listDeposits(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerFinanceSecurityDepositsListToRag(result) as ApiSuccess<ManagerFinanceSecurityDepositDomain[]>;
    }
    return result;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export security deposits ledger as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
