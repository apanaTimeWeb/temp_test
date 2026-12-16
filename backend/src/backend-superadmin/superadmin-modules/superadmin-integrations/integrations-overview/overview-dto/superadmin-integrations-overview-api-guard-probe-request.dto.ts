// RESPONSIBILITY: Validated DTO for integrations-overview API guard simulation endpoint.
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewApiGuardProbeService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class SuperadminIntegrationsOverviewApiGuardProbeRequestDto {
  @ApiPropertyOptional({ description: 'Selected registered library UUID.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Optional target tenant name or code when libraryId is omitted.' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  tenantName?: string;

  @ApiProperty({ description: 'Target API endpoint path under evaluation.' })
  @IsString()
  @MaxLength(200)
  endpoint!: string;

  @ApiProperty({ enum: ['GET', 'POST', 'PUT', 'DELETE'] })
  @IsIn(['GET', 'POST', 'PUT', 'DELETE'])
  method!: 'GET' | 'POST' | 'PUT' | 'DELETE';

  @ApiProperty({ enum: ['authorized', 'feature_disabled', 'rate_limit', 'unauthorized', 'ip_restricted'] })
  @IsIn(['authorized', 'feature_disabled', 'rate_limit', 'unauthorized', 'ip_restricted'])
  scenario!: 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
}
