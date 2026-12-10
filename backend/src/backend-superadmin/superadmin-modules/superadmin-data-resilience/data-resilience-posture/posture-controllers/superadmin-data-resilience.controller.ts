// RESPONSIBILITY: HTTP boundary of data-resilience-posture: serves GET /superadmin/data-resilience, GET /superadmin/data-resilience/metrics, GET /superadmin/data-resilience/rpo-rto-status, GET /superadmin/data-resilience/recent-activity, GET /superadmin/data-resilience/storage-breakdown; verifies the actor via guards and delegates to SuperadminDataResilienceService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminDataResilienceController -> SuperadminDataResilienceService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-services/superadmin-data-resilience.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - data-resilience-posture')
@Controller(['superadmin/data-resilience', 'api/v1/superadmin/data-resilience', 'superadmin/data/overview', 'api/v1/superadmin/data/overview'])
export class SuperadminDataResilienceController {
  constructor(private readonly service: SuperadminDataResilienceService) {}

  @ApiOperation({ summary: 'GET data-resilience-posture (root)' })
  @Get()
  getPosture(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getPosture(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-resilience-posture (metrics)' })
  @Get('metrics')
  getMetrics(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.getPosture(req, 'json'); }
  @ApiOperation({ summary: 'GET data-resilience-posture (rpo-rto-status)' })
  @Get('rpo-rto-status')
  getRpoRto(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.getPosture(req, 'json'); }
  @ApiOperation({ summary: 'GET data-resilience-posture (recent-activity)' })
  @Get('recent-activity')
  getRecentActivity(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.getPosture(req, 'json'); }
  @ApiOperation({ summary: 'GET data-resilience-posture (storage-breakdown)' })
  @Get('storage-breakdown')
  getStorageBreakdown(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.getPosture(req, 'json'); }
}
