// RESPONSIBILITY: HTTP query boundary of analytics-security-reports: serves GET /api/v1/superadmin/analytics/security-reports and /overview; verifies actor via guards and delegates to SuperadminAnalyticsSecurityReportsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsService -> response envelope or RAG markdown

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

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-filter.dto.js';
import { SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.js';
import { SuperadminAnalyticsSecurityReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports-rag.mapper.js';
import {
  SuperadminAnalyticsSecurityReportsService,
  type SecurityAnalyticsReportOverview,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

interface HttpHeaderSetter {
  setHeader(name: string, value: string): void;
}

/**
 * Query controller for superadmin security posture analytics.
 * Intent: Serve validated GET security report metrics and `?format=rag` markdown projections.
 * Edge Cases: Sets `Content-Type: text/markdown; charset=utf-8` when `format === 'rag'`.
 * Side Effects: None.
 * AI Notes: Thin HTTP boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-security-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsSecurityReportsController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

  /**
   * @description Retrieves platform security analytics metrics or RAG markdown projection.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param query - Validated filter DTO (startDate, endDate, format).
   * @param res - Optional passthrough response object for RAG Content-Type header.
   * @returns Security analytics overview object or markdown string when `?format=rag`.
   */
  @ApiOperation({ summary: 'GET analytics-security-reports (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Platform security analytics overview',
    type: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @Get()
  async getReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminAnalyticsSecurityReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<SecurityAnalyticsReportOverview | string> {
    return this.resolveReport(req, query, res);
  }

  /**
   * @description Retrieves platform security analytics overview metrics or RAG markdown projection.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param query - Validated filter DTO (startDate, endDate, format).
   * @param res - Optional passthrough response object for RAG Content-Type header.
   * @returns Security analytics overview object or markdown string when `?format=rag`.
   */
  @ApiOperation({ summary: 'GET analytics-security-reports (overview)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Platform security analytics overview',
    type: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter parameters' })
  @Get('overview')
  async getOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminAnalyticsSecurityReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<SecurityAnalyticsReportOverview | string> {
    return this.resolveReport(req, query, res);
  }

  private async resolveReport(
    req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    query: SuperadminAnalyticsSecurityReportsFilterDto,
    res?: HttpHeaderSetter,
  ): Promise<SecurityAnalyticsReportOverview | string> {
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
      return SuperadminAnalyticsSecurityReportsRagMapper.toRagDocument(report).document;
    }

    return report;
  }
}
