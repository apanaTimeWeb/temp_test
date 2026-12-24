// RESPONSIBILITY: HTTP boundary of settings-library-configuration: serves GET /superadmin/settings/library-configuration.
// FLOW: HTTP request -> SuperadminSettingsLibraryConfigurationQueryController -> SuperadminSettingsLibraryConfigurationService -> SuperadminResponseInterceptor | RAG mapper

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

import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-constants.js';
import { SuperadminSettingsLibraryConfigurationValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import { mapLibraryConfigToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-mappers/superadmin-settings-library-configuration-rag.mapper.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';
import type { SuperadminLibraryConfigurationDefaults } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-library-configuration')
@Controller(['superadmin/settings/library-configuration', 'api/v1/superadmin/settings/library-configuration'])
export class SuperadminSettingsLibraryConfigurationQueryController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET settings-library-configuration (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library configuration defaults retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Library configuration defaults not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getDefaults(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<
    SuperadminLibraryConfigurationDefaults | { format: 'rag'; markdown: string; data: SuperadminLibraryConfigurationDefaults }
  > {
    const { format, ...extra } = query ?? {};
    if (Object.keys(extra).length > 0) {
      throw new SuperadminSettingsLibraryConfigurationValidationException(
        'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
        'Unexpected query parameters are not allowed.',
        'errors.validation_failed',
      );
    }
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSettingsLibraryConfigurationValidationException(
        'SETTINGS.LIBRARY_CONFIG.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.getDefaults(this.extractActor(req));
    if (format === 'rag') {
      return mapLibraryConfigToRagMarkdown(res);
    }
    return res;
  }
}
