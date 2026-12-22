// RESPONSIBILITY: HTTP boundary of settings-general: serves PUT /, PATCH /, POST /reset.
// FLOW: HTTP request -> SuperadminSettingsGeneralCommandController -> SuperadminSettingsGeneralService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';
import type { SuperadminSettingsGeneralState } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-general')
@Controller(['superadmin/settings/general', 'api/v1/superadmin/settings/general'])
export class SuperadminSettingsGeneralCommandController {
  constructor(private readonly service: SuperadminSettingsGeneralService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT settings-general (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'General settings updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid general settings payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'General settings conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Put()
  updateGeneral(@Req() req: ReqShape, @Body() body: unknown): Promise<SuperadminSettingsGeneralState> {
    return this.service.updateGeneral(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH settings-general (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'General settings patched.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid general settings payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'General settings conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Patch()
  patchGeneral(@Req() req: ReqShape, @Body() body: unknown): Promise<SuperadminSettingsGeneralState> {
    return this.service.updateGeneral(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST settings-general (reset)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'General settings reset to defaults.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.CREATED)
  @Post('reset')
  resetGeneral(@Req() req: ReqShape): Promise<SuperadminSettingsGeneralState> {
    return this.service.resetGeneral(this.extractActor(req));
  }
}
