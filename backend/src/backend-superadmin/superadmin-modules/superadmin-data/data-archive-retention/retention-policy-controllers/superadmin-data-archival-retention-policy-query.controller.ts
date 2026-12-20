// RESPONSIBILITY: HTTP query boundary of data-archival-retention-policy with RBAC, response envelope, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminValidationPipe -> Controller -> Service

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  RETENTION_ENTITY_TYPES,
  STORAGE_TIERS,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-dto/superadmin-data-archival-retention-policy.dto.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - data-archival-retention-policy')
@Controller([
  'superadmin/data-archival/retention-policy',
  'api/v1/superadmin/data-archival/retention-policy',
  'superadmin/data',
  'api/v1/superadmin/data',
])
export class SuperadminDataArchivalRetentionPolicyQueryController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @ApiOperation({ summary: 'GET data-archival-retention-policy (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention policy or KPI-only RAG projection.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid format query value.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get()
  getPolicy(@Req() req: SuperadminRequest, @Query('format') format?: string) {
    return this.service.getPolicy(resolveVerifiedSuperadminActor(req), format);
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention overview policy and archival counts.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('retention/overview')
  getRetentionOverview(@Req() req: SuperadminRequest) {
    return this.service.getOverview(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/rules)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of retention rules.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('retention/rules')
  listRetentionRules(@Req() req: SuperadminRequest) {
    return this.service.listRules(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (archive/records)' })
  @ApiQuery({ name: 'entityType', required: false, enum: [...RETENTION_ENTITY_TYPES, 'ALL'] })
  @ApiQuery({ name: 'storageTier', required: false, enum: [...STORAGE_TIERS, 'ALL'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of archived records.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid entityType or storageTier filter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('archive/records')
  listArchiveRecords(
    @Req() req: SuperadminRequest,
    @Query('entityType') entityType?: string,
    @Query('storageTier') storageTier?: string,
  ) {
    return this.service.listArchiveRecords(resolveVerifiedSuperadminActor(req), { entityType, storageTier });
  }
}
