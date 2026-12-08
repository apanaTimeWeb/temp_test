import { ApiOperation, ApiTags } from '@nestjs/swagger';
// RESPONSIBILITY: Nest CQRS command routes for libraries-profile-configuration (Rule 48 & Rule 103).
// FLOW: HTTP PATCH -> superadmin-libraries-profile-configuration-command.controller.ts -> LibraryProfileUpdateService.

import { Body, Controller, Headers, Patch, Req, UseGuards, UseFilters } from '@nestjs/common';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';
import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@ApiTags('Superadmin - libraries-profile-configuration')
@Controller('api/v1/superadmin/libraries/profile')
@UseGuards(CorePlatformJwtGuard)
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
}
