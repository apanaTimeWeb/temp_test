// RESPONSIBILITY: Request/response contracts for security-overview cross-tenant isolation probe.
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength } from 'class-validator';

export class SuperadminSecurityOverviewIsolationProbeRequestDto {
  @ApiProperty({ description: 'Source library UUID representing actor tenant scope.' })
  @IsUUID()
  sourceLibraryId!: string;

  @ApiProperty({ description: 'Target library UUID attempted by the probe.' })
  @IsUUID()
  targetLibraryId!: string;

  @ApiProperty({ description: 'Target API endpoint path tested for tenant isolation.' })
  @IsString()
  @MaxLength(200)
  endpoint!: string;
}
