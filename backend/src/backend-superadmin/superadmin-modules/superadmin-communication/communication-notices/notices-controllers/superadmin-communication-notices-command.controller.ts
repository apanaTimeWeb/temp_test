// RESPONSIBILITY: HTTP boundary of communication-notices: serves POST /superadmin/communication/notices; verifies the actor via guards and delegates to SuperadminCommunicationNoticesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminCommunicationNoticesCommandController -> SuperadminCommunicationNoticesService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - communication-notices')
@Controller(['superadmin/communication/notices', 'api/v1/superadmin/communication/notices'])
export class SuperadminCommunicationNoticesCommandController {
  constructor(private readonly service: SuperadminCommunicationNoticesService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST communication-notices (root)' })
  @Post()
  publish(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.publish(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH communication-notices/:id' })
  @Patch(':id')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.update(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'DELETE communication-notices/:id' })
  @Delete(':id')
  remove(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.remove(this.extractActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST communication-notices/:id/broadcast' })
  @Post(':id/broadcast')
  broadcast(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.broadcast(this.extractActor(req), id);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
