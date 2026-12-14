// RESPONSIBILITY: HTTP query boundary of data-resilience-posture with RBAC, validation pipe, OpenAPI metadata, and ?format=rag support.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminDataResilienceController -> SuperadminDataResilienceService

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminDataResiliencePostureRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/data-resilience-posture-mappers/superadmin-data-resilience-posture-rag.mapper.js';
import type { DataResiliencePostureRecord } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-services/superadmin-data-resilience.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - data-resilience-posture')
@Controller([
  'superadmin/data-resilience',
  'api/v1/superadmin/data-resilience',
  'superadmin/data/overview',
  'api/v1/superadmin/data/overview',
])
export class SuperadminDataResilienceController {
  constructor(private readonly service: SuperadminDataResilienceService) {}

  @ApiOperation({ summary: 'GET data-resilience-posture (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Data resilience posture or RAG projection.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async getPosture(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ): Promise<
    | DataResiliencePostureRecord
    | { format: 'rag'; module: string; total: number; document: string }
  > {
    const posture = await this.service.getPosture(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return SuperadminDataResiliencePostureRagMapper.toRagDocument([
        posture as unknown as Record<string, unknown>,
      ]);
    }
    return posture;
  }

  @ApiOperation({ summary: 'GET data-resilience-posture (metrics)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Resilience metrics posture.' })
  @Get('metrics')
  getMetrics(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverviewMetrics(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-resilience-posture (rpo-rto-status)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'RPO/RTO posture.' })
  @Get('rpo-rto-status')
  getRpoRto(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getRpoRtoStatus(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-resilience-posture (recent-activity)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recent resilience activity posture.' })
  @Get('recent-activity')
  getRecentActivity(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getRecentActivity(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-resilience-posture (storage-breakdown)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Storage breakdown posture.' })
  @Get('storage-breakdown')
  getStorageBreakdown(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getStorageBreakdown(resolveVerifiedSuperadminActor(req));
  }
}
