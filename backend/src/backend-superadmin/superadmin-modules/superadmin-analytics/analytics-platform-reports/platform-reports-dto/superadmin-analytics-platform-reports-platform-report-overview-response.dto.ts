// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-platform-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto -> HTTP Response

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  PlatformFilterOptionsResponseDto,
  PlatformGrowthTimelinePointResponseDto,
  PlatformLibraryReportItemResponseDto,
  PlatformReportKpisResponseDto,
  PlatformStatusDistributionResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-overview-nested.dto.js';

/**
 * Response DTO for platform lifecycle analytics overview.
 * AI Notes: Mirrors frontend platformReportsOverviewSchema 1:1 (Rule 82A).
 */
export class SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto {
  @ApiProperty({ example: 42 }) declare activeLibraries: number;
  @ApiProperty({ example: 95.5 }) declare netRetentionPercent: number;
  @ApiProperty({ example: 4.5 }) declare churnRatePercent: number;
  @ApiProperty({ format: 'date-time' }) declare generatedAt: string;
  @ApiProperty({ type: PlatformReportKpisResponseDto }) declare kpis: PlatformReportKpisResponseDto;
  @ApiProperty({ type: [PlatformGrowthTimelinePointResponseDto] }) declare growthTimeline: PlatformGrowthTimelinePointResponseDto[];
  @ApiProperty({ type: [PlatformStatusDistributionResponseDto] }) declare statusDistribution: PlatformStatusDistributionResponseDto[];
  @ApiProperty({ type: [PlatformLibraryReportItemResponseDto] }) declare items: PlatformLibraryReportItemResponseDto[];
  @ApiProperty({ example: 42 }) declare totalCount: number;
  @ApiPropertyOptional({ example: 1 }) declare page?: number;
  @ApiPropertyOptional({ example: 10 }) declare limit?: number;
  @ApiPropertyOptional({ example: 5 }) declare totalPages?: number;
  @ApiPropertyOptional({ example: true }) declare hasNextPage?: boolean;
  @ApiPropertyOptional({ example: false }) declare hasPrevPage?: boolean;
  @ApiProperty({ type: PlatformFilterOptionsResponseDto }) declare filterOptions: PlatformFilterOptionsResponseDto;
}
