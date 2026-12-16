// RESPONSIBILITY: HTTP boundary of users-directory: serves POST /superadmin/users/directory, POST /superadmin/users/directory/whatsapp-dispatch; verifies the actor via guards and delegates to SuperadminUsersDirectoryUserCreateService, SuperadminUsersDirectoryBulkWhatsappDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersDirectoryCommandController -> SuperadminUsersDirectoryUserCreateService | SuperadminUsersDirectoryBulkWhatsappDispatchService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, HttpStatus, Param, Patch, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - users-directory')
@Controller([SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX}`])
export class SuperadminUsersDirectoryCommandController {
  constructor(
    private readonly createService: SuperadminUsersDirectoryUserCreateService,
    private readonly whatsappService: SuperadminUsersDirectoryBulkWhatsappDispatchService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-directory (root)' })
  @ApiResponse({ status: 201, description: 'Directory user created.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 409, description: 'Duplicate username or email.' })
  @Post()
  create(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.createService.create(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-directory (whatsapp-dispatch)' })
  @ApiResponse({ status: 201, description: 'Bulk WhatsApp dispatch executed.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.whatsappService.execute(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH users-directory (:id)' })
  @ApiResponse({ status: 200, description: 'Directory user updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Directory user not found.' })
  @Patch(':id')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.createService.update(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'PATCH users-directory (:id/status)' })
  @ApiResponse({ status: 200, description: 'Directory user status updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Directory user not found.' })
  @Patch(':id/status')
  updateStatus(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.createService.updateStatus(this.extractActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'DELETE users-directory (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory user soft-deleted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid user identifier or self-delete attempt.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Directory user not found.' })
  @Delete(':id')
  remove(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
  ) {
    return this.createService.softDelete(this.extractActor(req), id);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
