// RESPONSIBILITY: HTTP command boundary of communication-notices with RBAC, idempotency, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminCommunicationNoticesCommandController

import {
  Body,
  Controller,
  Delete,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - communication-notices')
@Controller(['superadmin/communication/notices', 'api/v1/superadmin/communication/notices'])
export class SuperadminCommunicationNoticesCommandController {
  constructor(private readonly service: SuperadminCommunicationNoticesService) {}

  @ApiOperation({ summary: 'POST communication-notices (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Communication notice published.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notice payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post()
  publish(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.service.publish(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH communication-notices/:id' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Communication notice updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notice ID or payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Patch(':id')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.service.update(resolveVerifiedSuperadminActor(req), id, body);
  }

  @ApiOperation({ summary: 'DELETE communication-notices/:id' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Communication notice soft-deleted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notice ID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Delete(':id')
  remove(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.service.remove(resolveVerifiedSuperadminActor(req), id);
  }

  @ApiOperation({ summary: 'POST communication-notices/:id/broadcast' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Communication notice broadcast recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notice ID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post(':id/broadcast')
  broadcast(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.service.broadcast(resolveVerifiedSuperadminActor(req), id);
  }
}
