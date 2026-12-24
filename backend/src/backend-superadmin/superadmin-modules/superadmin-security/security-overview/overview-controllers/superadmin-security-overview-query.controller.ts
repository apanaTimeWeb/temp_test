// RESPONSIBILITY: HTTP boundary of security-overview: serves GET /, GET /libraries, POST /isolation-probe, GET /admins, POST /impersonation.
// FLOW: HTTP request -> SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  HttpCode,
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

import { SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-constants.js';
import { SuperadminSecurityOverviewImpersonationRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-impersonation-request.dto.js';
import { SuperadminSecurityOverviewIsolationProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-isolation-probe-request.dto.js';
import { SuperadminSecurityOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';
import { SuperadminSecurityOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-mappers/superadmin-security-overview-rag.mapper.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';
import type {
  SecurityOverviewAdminAccount,
  SecurityOverviewEnvelope,
  SecurityOverviewImpersonationResult,
  SecurityOverviewIsolationProbeResult,
  SecurityOverviewLibraryOption,
  SecurityOverviewPosture,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-types/superadmin-security-overview-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-overview')
@Controller(['superadmin/security/overview', 'api/v1/superadmin/security/overview'])
export class SuperadminSecurityOverviewQueryController {
  constructor(private readonly service: SuperadminSecurityOverviewService) {}

  @ApiOperation({ summary: 'GET security-overview (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security overview posture retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @UseInterceptors(SuperadminResponseInterceptor)
  @Get()
  async getPosture(
    @Req() req: ReqShape,
    @Query('format') format?: string,
  ): Promise<SecurityOverviewPosture | { format: 'rag'; module: string; total: number; document: string }> {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSecurityOverviewValidationException(
        'SECURITY.OVERVIEW.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const posture = await this.service.getPosture(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return SuperadminSecurityOverviewRagMapper.toRagDocument([posture as unknown as Record<string, unknown>]);
    }
    return posture;
  }

  @ApiOperation({ summary: 'GET security-overview (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered library tenants for isolation probe testing.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @UseInterceptors(SuperadminResponseInterceptor)
  @Get('libraries')
  listLibraries(@Req() req: ReqShape): Promise<SecurityOverviewEnvelope<ReadonlyArray<SecurityOverviewLibraryOption>>> {
    return this.service.listLibraries(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiOperation({ summary: 'POST security-overview (isolation-probe)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Cross-tenant isolation verification verdict.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid probe payload or missing library.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Post('isolation-probe')
  runIsolationProbe(
    @Req() req: ReqShape,
    @Body() dto: SuperadminSecurityOverviewIsolationProbeRequestDto,
  ): Promise<SecurityOverviewEnvelope<SecurityOverviewIsolationProbeResult>> {
    return this.service.runIsolationProbe(resolveVerifiedSuperadminActor(req), dto);
  }

  @ApiOperation({ summary: 'GET security-overview (admins)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory admin accounts for audited governance impersonation.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @UseInterceptors(SuperadminResponseInterceptor)
  @Get('admins')
  listAdminAccounts(@Req() req: ReqShape): Promise<SecurityOverviewEnvelope<ReadonlyArray<SecurityOverviewAdminAccount>>> {
    return this.service.listAdminAccounts(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @HttpCode(HttpStatus.CREATED)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiOperation({ summary: 'POST security-overview (impersonation)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Audited impersonation session started and persisted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid impersonation payload or missing target admin.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Post('impersonation')
  startImpersonationSession(
    @Req() req: ReqShape,
    @Body() dto: SuperadminSecurityOverviewImpersonationRequestDto,
  ): Promise<SecurityOverviewEnvelope<SecurityOverviewImpersonationResult>> {
    return this.service.startImpersonationSession(resolveVerifiedSuperadminActor(req), dto);
  }
}
