// RESPONSIBILITY: HTTP query boundary of api-access-keys: serves GET /superadmin/api-access/keys with DTO validation and ?format=rag support.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminApiAccessKeysQueryController

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_API_ACCESS_KEYS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';
import { SuperadminApiAccessKeysApiKeyListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-api-key-list-response.dto.js';
import { SuperadminApiAccessKeysFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-filter.dto.js';
import { SuperadminApiAccessKeysRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-mappers/superadmin-api-access-keys-rag.mapper.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-services/superadmin-api-access-keys.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - api-access-keys')
@Controller([...SUPERADMIN_API_ACCESS_KEYS_ROUTE_PREFIXES])
export class SuperadminApiAccessKeysQueryController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

  @ApiOperation({ summary: 'GET api-access-keys (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of API access key metadata records (or markdown when ?format=rag).',
    type: SuperadminApiAccessKeysApiKeyListResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminApiAccessKeysFilterDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<SuperadminApiAccessKeysApiKeyListResponseDto | string> {
    const result = await this.service.list(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminApiAccessKeysRagMapper.toRagDocument(result);
    }
    return result;
  }
}
