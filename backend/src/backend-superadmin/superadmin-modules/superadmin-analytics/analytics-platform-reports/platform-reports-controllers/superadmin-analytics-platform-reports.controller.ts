// RESPONSIBILITY: HTTP query boundary of analytics-platform-reports: serves GET /api/v1/superadmin/analytics/platform-reports; verifies actor via guards and delegates to SuperadminAnalyticsPlatformReportsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsController -> SuperadminAnalyticsPlatformReportsService -> response envelope or RAG markdown

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-filter.dto.js';
import { SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.js';
import { SuperadminAnalyticsPlatformReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.js';
import {
  SuperadminAnalyticsPlatformReportsService,
  type PlatformAnalyticsReportOverview,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

interface HttpHeaderSetter {
  setHeader(name: string, value: string): void;
}

/**
 * Query controller for superadmin platform lifecycle analytics.
 * Intent: Serve validated GET platform report metrics and `?format=rag` markdown projections.
 * Edge Cases: Sets `Content-Type: text/markdown; charset=utf-8` when `format === 'rag'`.
 * Side Effects: None.
 * AI Notes: Thin HTTP boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-platform-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsPlatformReportsController {
  constructor(private readonly service: SuperadminAnalyticsPlatformReportsService) {}

  /**
   * @description Retrieves platform lifecycle analytics metrics or RAG markdown projection.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param query - Validated filter DTO (libraryId, startDate, endDate, format).
   * @param res - Optional passthrough response object for RAG Content-Type header.
   * @returns Platform analytics overview object or markdown string when `?format=rag`.
   */
  @ApiOperation({ summary: 'GET analytics-platform-reports (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Platform lifecycle analytics overview',
    type: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @Get()
  async getReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminAnalyticsPlatformReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<PlatformAnalyticsReportOverview | string> {
    const report = await this.service.getReport(resolveVerifiedSuperadminActor(req), {
      libraryId: query?.libraryId,
      branchId: query?.branchId,
      plan: query?.plan,
      status: query?.status,
      adminId: query?.adminId,
      paymentStatus: query?.paymentStatus,
      dateRange: query?.dateRange,
      searchQuery: query?.searchQuery,
      page: query?.page,
      limit: query?.limit,
      sortBy: query?.sortBy,
      sortOrder: query?.sortOrder,
      startDate: query?.startDate,
      endDate: query?.endDate,
    });

    if (query?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAnalyticsPlatformReportsRagMapper.toRagDocument(report).document;
    }

    return report;
  }
}
