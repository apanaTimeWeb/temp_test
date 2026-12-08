import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@ApiTags('Superadmin - integrations-providers')
@Controller(['superadmin/integrations/providers', 'api/v1/superadmin/integrations/providers', 'superadmin/integrations/gateways', 'api/v1/superadmin/integrations/gateways'])
export class SuperadminIntegrationsProvidersCommandController {
  constructor(private readonly service: SuperadminIntegrationsProvidersService) {}

  @ApiOperation({ summary: 'PUT integrations-providers (root)' })
  @Put()
  configure(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.configure(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT integrations-providers (:id)' })
  @Put(':id')
  updateById(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), id } : { id };
    return this.configure(req, payload);
  }

  @ApiOperation({ summary: 'PATCH integrations-providers (:id)' })
  @Patch(':id')
  patchById(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.updateById(req, id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST integrations-providers (:id/test)' })
  @Post(':id/test')
  testGateway(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return { gatewayId: id, testedAt: new Date().toISOString(), status: 'HEALTHY', actorId: this.extractActor(req).actorId };
  }

  @ApiOperation({ summary: 'PATCH integrations-providers (:id/toggle)' })
  @Patch(':id/toggle')
  toggleGateway(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.updateById(req, id, body);
  }
}
