// RESPONSIBILITY: Query controller for manager member trust scores (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_TRUST_SCORES_RATE_TIER } from '../trust-scores-constants/manager-finance-trust-scores.constants.ts';
import type { ManagerFinanceTrustScoreDomain } from '../trust-scores-domain/manager-finance-trust-scores.domain.ts';
import { ManagerTrustScoresQueryDto } from '../trust-scores-dto/manager-finance-trust-scores.dto.ts';
import { ManagerFinanceTrustScoresService } from '../trust-scores-services/manager-finance-trust-scores.service.ts';

@ApiTags('Manager Finance - Trust Scores')
@Controller('api/v1/manager/finance/trust-scores')
export class ManagerFinanceTrustScoresQueryController {
  constructor(private readonly service: ManagerFinanceTrustScoresService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'List member trust scores and reliability badges' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listTrustScores(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain[]>> {
    return this.service.listTrustScores(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Export member trust scores as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }

  @Get(':smartId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Get trust score detail by smartId or member UUID' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getBySmartId(
    @ManagerTenantId() gymId: string | undefined,
    @Param('smartId') smartId: string,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain>> {
    return this.service.getBySmartId(gymId, smartId);
  }
}
