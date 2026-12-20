// RESPONSIBILITY: HTTP boundary of integrations-providers: serves GET /superadmin/integrations/providers; verifies the actor via guards and delegates to SuperadminIntegrationsProvidersService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsProvidersQueryController -> SuperadminIntegrationsProvidersService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationsProvidersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-mappers/superadmin-integrations-providers-rag.mapper.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-services/superadmin-integrations-providers.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - integrations-providers')
@Controller(['superadmin/integrations/providers', 'api/v1/superadmin/integrations/providers', 'superadmin/integrations/gateways', 'api/v1/superadmin/integrations/gateways'])
export class SuperadminIntegrationsProvidersQueryController {
  constructor(private readonly service: SuperadminIntegrationsProvidersService) {}

  @ApiOperation({ summary: 'GET integrations-providers (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration providers retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('environment') environment?: string,
    @Query('enabled') enabled?: string,
  ) {
    const filter = {
      ...(environment ? { environment } : {}),
      ...(enabled !== undefined && enabled !== '' ? { enabled } : {}),
    };
    const res = await this.service.list(this.extractActor(req), filter);
    if (format === 'rag') {
      return SuperadminIntegrationsProvidersRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  @ApiOperation({ summary: 'GET integrations-providers (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration provider retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Integration provider not found.' })
  @Get(':id')
  async getById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
  ) {
    return this.service.getById(this.extractActor(req), id);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
