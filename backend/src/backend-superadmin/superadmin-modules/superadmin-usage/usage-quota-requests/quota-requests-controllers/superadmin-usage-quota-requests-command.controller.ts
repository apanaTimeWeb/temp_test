// RESPONSIBILITY: HTTP boundary of usage-quota-requests: serves POST approve/reject commands; verifies actor via guards and delegates to SuperadminUsageQuotaRequestsOrchestratorService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsageQuotaRequestsCommandController -> SuperadminUsageQuotaRequestsOrchestratorService -> response envelope

import { Body, Controller, HttpStatus, Param, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-approve-request.dto.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-reject-request.dto.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';

type ControllerRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

function mergeBodyWithRouteId(body: unknown, id: string): Record<string, unknown> {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      out[key] = value;
    }
    out.requestId = id;
    return out;
  }
  return { requestId: id };
}

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - usage-quota-requests')
@Controller([SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX}`])
export class SuperadminUsageQuotaRequestsCommandController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (approve)' })
  @ApiBody({ type: SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quota request approved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Quota request not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Quota request already reviewed.' })
  @Post('approve')
  approve(@Req() req: ControllerRequest, @Body() body: unknown) {
    return this.orchestrator.approve(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (:id/approve)' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quota request approved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Quota request not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Quota request already reviewed.' })
  @Post(':id/approve')
  approveById(@Req() req: ControllerRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.orchestrator.approve(this.extractActor(req), mergeBodyWithRouteId(body, id));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (reject)' })
  @ApiBody({ type: SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quota request rejected.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Quota request not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Quota request already reviewed.' })
  @Post('reject')
  reject(@Req() req: ControllerRequest, @Body() body: unknown) {
    return this.orchestrator.reject(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (:id/reject)' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quota request rejected.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Quota request not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Quota request already reviewed.' })
  @Post(':id/reject')
  rejectById(@Req() req: ControllerRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.orchestrator.reject(this.extractActor(req), mergeBodyWithRouteId(body, id));
  }

  private extractActor(req: ControllerRequest) {
    return resolveVerifiedSuperadminActor(req);
  }
}
