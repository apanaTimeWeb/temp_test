// RESPONSIBILITY: HTTP query boundary of settings-branding: serves GET /superadmin/settings/branding.
// FLOW: HTTP request -> SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Query,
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
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SETTINGS_BRANDING_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-constants.js';
import { SuperadminSettingsBrandingValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import { mapBrandingToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-mappers/superadmin-settings-branding-rag.mapper.js';
import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';
import type { SuperadminSettingsBrandingState } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-branding')
@Controller(['superadmin/settings/branding', 'api/v1/superadmin/settings/branding'])
export class SuperadminSettingsBrandingQueryController {
  constructor(private readonly service: SuperadminSettingsBrandingService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET settings-branding (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SETTINGS_BRANDING_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branding settings retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branding settings not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getBranding(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<
    SuperadminSettingsBrandingState | { format: 'rag'; markdown: string; data: SuperadminSettingsBrandingState }
  > {
    const { format, ...extra } = query ?? {};
    if (Object.keys(extra).length > 0) {
      throw new SuperadminSettingsBrandingValidationException(
        'SETTINGS.BRANDING.VALIDATION_FAILED',
        'Unexpected query parameters are not allowed.',
        'errors.validation_failed',
      );
    }
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSettingsBrandingValidationException(
        'SETTINGS.BRANDING.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.getBranding(this.extractActor(req));
    if (format === 'rag') {
      return mapBrandingToRagMarkdown(res);
    }
    return res;
  }
}
