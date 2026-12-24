// RESPONSIBILITY: HTTP boundary of system-health-overview: telemetry query, diagnostics run, and audited operational actions.
// FLOW: HTTP request -> SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService -> response envelope

import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Post,
  Query,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-constants/superadmin-system-health-overview-constants.js';
import { SuperadminSystemHealthOverviewDiagnosticExecutionRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-diagnostic-execution-request.dto.js';
import { SuperadminSystemHealthOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-query.dto.js';
import { SuperadminSystemHealthOverviewActionRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-service-restart-request.dto.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

type HealthReq = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - system-health-overview')
@Controller([SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminSystemHealthOverviewController {
  constructor(private readonly service: SuperadminSystemHealthOverviewService) {}

  @ApiOperation({ summary: 'Get system health overview (supports ?format=json|rag)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'System health overview retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden: missing superadmin.system.health.view permission.' })
  @UseInterceptors(SuperadminResponseInterceptor)
  @Get()
  getHealth(@Req() req: HealthReq, @Query() query: SuperadminSystemHealthOverviewQueryDto = {}) {
    return this.service.getHealth(resolveVerifiedSuperadminActor(req), query);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'Run full-stack system health diagnostics sweep' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Diagnostics completed.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Post('diagnostics')
  runDiagnostics(@Req() req: HealthReq, @Body() _dto: SuperadminSystemHealthOverviewDiagnosticExecutionRequestDto) {
    return this.service.runDiagnostics(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'Execute audited system health control action' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Operational action completed and audited.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid action or unknown runtime control flag.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Post('actions')
  executeAction(@Req() req: HealthReq, @Body() dto: SuperadminSystemHealthOverviewActionRequestDto) {
    return this.service.executeAction(resolveVerifiedSuperadminActor(req), dto);
  }
}
