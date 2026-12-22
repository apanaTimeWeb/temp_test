// RESPONSIBILITY: HTTP query controller for superadmin-security-threats.
// FLOW: HTTP request -> SuperadminSecurityThreatsQueryController -> SuperadminSecurityThreatsService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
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
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SECURITY_THREATS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-constants.js';
import { SuperadminSecurityThreatsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import { mapSecurityThreatsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-mappers/superadmin-security-threats-rag.mapper.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';
import type { SecurityThreatsListResult } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-threats')
@Controller(['superadmin/security/threats', 'api/v1/superadmin/security/threats'])
export class SuperadminSecurityThreatsQueryController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-threats (paginated list)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'severity', required: false, enum: ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
  @ApiQuery({ name: 'status', required: false, enum: ['ALL', 'OPEN', 'MITIGATED'] })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SECURITY_THREATS_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security threats fetched.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or format.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async list(
    @Req() req: ReqShape,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('severity') severity?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('format') format?: string,
  ): Promise<
    SecurityThreatsListResult | { format: 'rag'; markdown: string; data: SecurityThreatsListResult }
  > {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.list(this.extractActor(req), { page, limit, severity, status, search });
    if (format === 'rag') {
      return mapSecurityThreatsToRagMarkdown(res);
    }
    return res;
  }
}
