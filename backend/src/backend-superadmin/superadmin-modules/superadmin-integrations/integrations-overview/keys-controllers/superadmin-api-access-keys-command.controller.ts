// RESPONSIBILITY: HTTP command boundary of api-access-keys: serves POST /keys, DELETE /keys/:keyId, POST /keys/:keyId/rotate with DTO validation and idempotency.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminApiAccessKeysCommandController

import {
  Body,
  Controller,
  Delete,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_API_ACCESS_KEYS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';
import { SuperadminApiAccessKeysApiKeyCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-api-key-create-request.dto.js';
import { SuperadminApiAccessKeysCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-command-response.dto.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-services/superadmin-api-access-keys.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiTags('Superadmin - api-access-keys')
@Controller([...SUPERADMIN_API_ACCESS_KEYS_ROUTE_PREFIXES])
export class SuperadminApiAccessKeysCommandController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

  @ApiOperation({ summary: 'POST api-access-keys (root)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'API access key issued.',
    type: SuperadminApiAccessKeysCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid key creation payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post()
  async issue(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminApiAccessKeysApiKeyCreateRequestDto,
  ): Promise<SuperadminApiAccessKeysCommandResponseDto> {
    return this.service.issue(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'DELETE api-access-keys (:keyId)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API access key revoked.',
    type: SuperadminApiAccessKeysCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid keyId UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'API access key not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Delete(':keyId')
  async revoke(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('keyId', new ParseUUIDPipe()) keyId: string,
  ): Promise<SuperadminApiAccessKeysCommandResponseDto> {
    return this.service.revoke(resolveVerifiedSuperadminActor(req), keyId);
  }

  @ApiOperation({ summary: 'POST api-access-keys (:keyId/rotate)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API access key rotated.',
    type: SuperadminApiAccessKeysCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid keyId UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'API access key not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Cannot rotate a revoked key.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post(':keyId/rotate')
  async rotate(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('keyId', new ParseUUIDPipe()) keyId: string,
  ): Promise<SuperadminApiAccessKeysCommandResponseDto> {
    return this.service.rotate(resolveVerifiedSuperadminActor(req), keyId);
  }
}
