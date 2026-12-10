// RESPONSIBILITY: HTTP boundary of users-directory: serves POST /superadmin/users/directory, POST /superadmin/users/directory/whatsapp-dispatch; verifies the actor via guards and delegates to SuperadminUsersDirectoryUserCreateService, SuperadminUsersDirectoryBulkWhatsappDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersDirectoryCommandController -> SuperadminUsersDirectoryUserCreateService | SuperadminUsersDirectoryBulkWhatsappDispatchService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, Patch, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - users-directory')
@Controller([SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX}`])
export class SuperadminUsersDirectoryCommandController {
  constructor(
    private readonly createService: SuperadminUsersDirectoryUserCreateService,
    private readonly whatsappService: SuperadminUsersDirectoryBulkWhatsappDispatchService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-directory (root)' })
  @Post()
  create(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.createService.create(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-directory (whatsapp-dispatch)' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.whatsappService.execute(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH users-directory (:id)' })
  @Patch(':id')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.createService.update(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'PATCH users-directory (:id/status)' })
  @Patch(':id/status')
  updateStatus(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.createService.updateStatus(this.extractActor(req), id, body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
