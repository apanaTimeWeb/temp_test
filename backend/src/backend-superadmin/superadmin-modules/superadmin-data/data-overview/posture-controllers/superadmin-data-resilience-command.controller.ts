// RESPONSIBILITY: Command controller for data overview quick-backup and restore-drill with RBAC, response envelope, idempotency, and validation pipe.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> CommandController -> Service

import { Body, Controller, HttpStatus, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import type {
  QuickBackupCommandRecord,
  RestoreDrillCommandRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-services/superadmin-data-resilience.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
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
export class SuperadminDataResilienceCommandController {
  constructor(private readonly service: SuperadminDataResilienceService) {}

  @ApiOperation({ summary: 'POST data-resilience-posture (quick-backup)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quick backup queued in PostgreSQL.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid quick-backup payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate key or soft-deleted backup record conflict.' })
  @Post('quick-backup')
  triggerQuickBackup(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body?: unknown,
  ): Promise<QuickBackupCommandRecord> {
    return this.service.triggerQuickBackup(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST data-resilience-posture (restore-drill)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Sandbox restore verification drill executed and logged.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Restore drill conflict.' })
  @Post('restore-drill')
  runRestoreDrill(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
  ): Promise<RestoreDrillCommandRecord> {
    return this.service.runRestoreDrill(resolveVerifiedSuperadminActor(req));
  }
}
