// RESPONSIBILITY: HTTP query boundary of communication-notices with RBAC, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminCommunicationNoticesQueryController

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - communication-notices')
@Controller(['superadmin/communication/notices', 'api/v1/superadmin/communication/notices'])
export class SuperadminCommunicationNoticesQueryController {
  constructor(private readonly service: SuperadminCommunicationNoticesService) {}

  @ApiOperation({ summary: 'GET communication-notices (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of communication notices or RAG document.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.service.list(resolveVerifiedSuperadminActor(req), format);
  }

  @ApiOperation({ summary: 'GET communication-notices/libraries' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered libraries available for in-app notice targeting.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('libraries')
  listTargetLibraries(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
  ) {
    return this.service.listTargetLibraries(resolveVerifiedSuperadminActor(req));
  }
}
