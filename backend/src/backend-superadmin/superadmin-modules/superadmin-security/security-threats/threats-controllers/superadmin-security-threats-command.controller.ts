// RESPONSIBILITY: HTTP command controller for superadmin-security-threats (report + mitigate).
// FLOW: HTTP request -> SuperadminSecurityThreatsCommandController -> SuperadminSecurityThreatsService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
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

import type { ReportThreatInputDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-dto/superadmin-security-threats.dto.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';
import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-threats')
@Controller(['superadmin/security/threats', 'api/v1/superadmin/security/threats'])
export class SuperadminSecurityThreatsCommandController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'POST security-threats (report new incident)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Threat incident persisted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid threat payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Threat record conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.CREATED)
  @Post()
  report(@Req() req: ReqShape, @Body() body: ReportThreatInputDto): Promise<SecurityThreatRecord> {
    return this.service.report(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH security-threats/:id/mitigate (mark incident mitigated)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiParam({ name: 'id', description: 'Threat record ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Threat incident marked mitigated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid threat ID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Threat incident not found.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Patch(':id/mitigate')
  mitigate(@Req() req: ReqShape, @Param('id') id: string): Promise<SecurityThreatRecord> {
    return this.service.mitigate(this.extractActor(req), id);
  }
}
