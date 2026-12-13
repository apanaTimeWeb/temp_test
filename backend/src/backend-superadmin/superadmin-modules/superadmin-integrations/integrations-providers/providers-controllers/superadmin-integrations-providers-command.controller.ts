// RESPONSIBILITY: HTTP boundary of integrations-providers: serves PUT /superadmin/integrations/providers, PUT /superadmin/integrations/providers/:id, PATCH /superadmin/integrations/providers/:id, POST /superadmin/integrations/providers/:id/test, PATCH /superadmin/integrations/providers/:id/toggle; verifies the actor via guards and delegates to SuperadminIntegrationsProvidersService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsProvidersCommandController -> SuperadminIntegrationsProvidersService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integrations-providers')
@Controller(['superadmin/integrations/providers', 'api/v1/superadmin/integrations/providers', 'superadmin/integrations/gateways', 'api/v1/superadmin/integrations/gateways'])
export class SuperadminIntegrationsProvidersCommandController {
  constructor(private readonly service: SuperadminIntegrationsProvidersService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT integrations-providers (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration provider configured successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid provider configuration payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Put()
  configure(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.configure(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT integrations-providers (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration provider updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid provider id or payload.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Path id does not match providerKey.' })
  @Put(':id')
  updateById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.configureById(this.extractActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PATCH integrations-providers (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration provider patched successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid provider id or payload.' })
  @Patch(':id')
  patchById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.configureById(this.extractActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST integrations-providers (:id/test)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Configured integration provider state verified.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Integration provider is not configured.' })
  @Post(':id/test')
  testGateway(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.testGateway(this.extractActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PATCH integrations-providers (:id/toggle)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration provider toggled successfully.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Integration provider is not configured.' })
  @Patch(':id/toggle')
  toggleGateway(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.toggleById(this.extractActor(req), id, body);
  }
}
