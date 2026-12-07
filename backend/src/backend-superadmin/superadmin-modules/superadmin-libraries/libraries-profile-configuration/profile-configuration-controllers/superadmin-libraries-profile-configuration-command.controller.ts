// RESPONSIBILITY: Nest CQRS command routes for libraries-profile-configuration (Rule 48 & Rule 103).
// FLOW: HTTP PATCH -> superadmin-libraries-profile-configuration-command.controller.ts -> LibraryProfileUpdateService.

import { Body, Controller, Headers, Patch, Req, UseGuards, UseFilters } from '@nestjs/common';
import { CorePlatformJwtGuard } from '../../../../../core/identity/guards/core-platform-jwt.guard.ts';
import { CoreApiExceptionFilter } from '../../../../../core/http/filters/core-api-exception.filter.ts';
import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '../profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.ts';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '../profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.ts';

@Controller('api/v1/superadmin/libraries/profile')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesProfileConfigurationCommandController {
  constructor(private readonly updateService: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService) {}

  @Patch()
  async updateProfile(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    return this.updateService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }
}
