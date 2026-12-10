// RESPONSIBILITY: Command controller for data overview quick-backup (Rule 48, ISSUE-128).
// FLOW: HTTP request -> SuperadminDataResilienceCommandController -> services -> response envelope

import { randomUUID } from 'node:crypto';

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - data-resilience-posture')
@Controller(['superadmin/data-resilience', 'api/v1/superadmin/data-resilience', 'superadmin/data/overview', 'api/v1/superadmin/data/overview'])
export class SuperadminDataResilienceCommandController {
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST data-resilience-posture (quick-backup)' })
  @Post('quick-backup')
  triggerQuickBackup(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    const actor = resolveVerifiedSuperadminActor(req);
    return { id: randomUUID(), scope: 'PLATFORM_FULL', status: 'QUEUED', actorId: actor.actorId, createdAt: new Date().toISOString() };
  }
}
