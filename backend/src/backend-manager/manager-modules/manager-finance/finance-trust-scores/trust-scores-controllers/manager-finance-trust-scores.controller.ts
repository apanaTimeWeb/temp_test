// RESPONSIBILITY: Query controller for manager member trust scores (Rule 48).
// FLOW: HTTP request -> ManagerFinanceTrustScoresQueryController -> ManagerFinanceTrustScoresService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceTrustScoresListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores-rag.mapper.js';
import { MANAGER_TRUST_SCORES_RATE_TIER } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import { ManagerTrustScoresQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-dto/manager-finance-trust-scores.dto.js';
import { ManagerFinanceTrustScoresService } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';

@ApiTags('Manager Finance - Trust Scores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/trust-scores')
export class ManagerFinanceTrustScoresQueryController {
  constructor(private readonly service: ManagerFinanceTrustScoresService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'List member trust scores and reliability badges' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listTrustScores(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain[]>> {
    return this.service.listTrustScores(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Export member trust scores as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }

  @Get(':smartId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Get trust score detail by smartId or member UUID' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getBySmartId(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('smartId') smartId: string,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain>> {
    return this.service.getBySmartId(libraryId, smartId);
  }
}
