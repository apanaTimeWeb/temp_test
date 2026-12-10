// RESPONSIBILITY: Nest CQRS command routes for libraries-profile-configuration (Rule 48 & Rule 103).
// FLOW: HTTP request -> SuperadminLibrariesProfileConfigurationCommandController -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Headers, Patch, Put, Req, UseGuards, UseFilters } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - libraries-profile-configuration')
@Controller('api/v1/superadmin/libraries/profile')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesProfileConfigurationCommandController {
  constructor(private readonly updateService: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService) {}

  @ApiOperation({ summary: 'PATCH libraries-profile-configuration (root)' })
  @Patch()
  async updateProfile(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    return this.updateService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'PUT libraries-profile-configuration (root)' })
  @Put()
  async replaceProfile(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    return this.updateService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }
}
