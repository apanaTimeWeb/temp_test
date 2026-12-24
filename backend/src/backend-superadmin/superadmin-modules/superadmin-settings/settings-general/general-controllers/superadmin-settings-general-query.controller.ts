// RESPONSIBILITY: HTTP boundary of settings-general: serves GET /superadmin/settings/general.
// FLOW: HTTP request -> SuperadminSettingsGeneralQueryController -> SuperadminSettingsGeneralService -> SuperadminResponseInterceptor | RAG mapper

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

import { SUPERADMIN_SETTINGS_GENERAL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-constants.js';
import { SuperadminSettingsGeneralValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import { mapGeneralSettingsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-mappers/superadmin-settings-general-rag.mapper.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';
import type { SuperadminSettingsGeneralState } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-general')
@Controller(['superadmin/settings/general', 'api/v1/superadmin/settings/general'])
export class SuperadminSettingsGeneralQueryController {
  constructor(private readonly service: SuperadminSettingsGeneralService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET settings-general (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SETTINGS_GENERAL_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'General settings retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'General settings not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getGeneral(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<
    SuperadminSettingsGeneralState | { format: 'rag'; markdown: string; data: SuperadminSettingsGeneralState }
  > {
    const { format, ...extra } = query ?? {};
    if (Object.keys(extra).length > 0) {
      throw new SuperadminSettingsGeneralValidationException(
        'SETTINGS.GENERAL.VALIDATION_FAILED',
        'Unexpected query parameters are not allowed.',
        'errors.validation_failed',
      );
    }
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSettingsGeneralValidationException(
        'SETTINGS.GENERAL.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.getGeneral(this.extractActor(req));
    if (format === 'rag') {
      return mapGeneralSettingsToRagMarkdown(res);
    }
    return res;
  }
}
