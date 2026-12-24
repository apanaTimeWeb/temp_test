// RESPONSIBILITY: HTTP boundary of users-directory commands: serves POST create, POST whatsapp-dispatch, PATCH :id, PATCH :id/status, DELETE :id (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersDirectoryCommandController -> services -> response envelope

import { Body, Controller, Delete, HttpStatus, Param, Patch, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminUsersDirectoryUserCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-create-request.dto.js';
import { SuperadminUsersDirectoryUserUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-update-request.dto.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

type ControllerRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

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

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (root)' })
  @ApiBody({ type: SuperadminUsersDirectoryUserCreateRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Directory user created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate username or email.' })
  @Post()
  create(@Req() req: ControllerRequest, @Body() body: unknown) {
    return this.createService.create(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (whatsapp-dispatch)' })
  @ApiBody({ type: SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Bulk WhatsApp dispatch executed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(@Req() req: ControllerRequest, @Body() body: unknown) {
    return this.whatsappService.execute(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'PATCH users-directory (:id)' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: SuperadminUsersDirectoryUserUpdateRequestDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory user updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Directory user not found.' })
  @Patch(':id')
  update(@Req() req: ControllerRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.createService.update(this.extractActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'PATCH users-directory (:id/status)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory user status updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Directory user not found.' })
  @Patch(':id/status')
  updateStatus(@Req() req: ControllerRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.createService.updateStatus(this.extractActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'DELETE users-directory (:id)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory user soft-deleted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid user identifier or self-delete attempt.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Directory user not found.' })
  @Delete(':id')
  remove(@Req() req: ControllerRequest, @Param('id') id: string) {
    return this.createService.softDelete(this.extractActor(req), id);
  }

  private extractActor(req: ControllerRequest) {
    return resolveVerifiedSuperadminActor(req);
  }
}
