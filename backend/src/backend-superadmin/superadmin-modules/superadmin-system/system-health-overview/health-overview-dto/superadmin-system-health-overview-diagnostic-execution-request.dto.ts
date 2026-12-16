// RESPONSIBILITY: Validated DTO for system-health-overview diagnostic execution.
// FLOW: SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SuperadminSystemHealthOverviewDiagnosticExecutionRequestDto {
  @ApiPropertyOptional({ description: 'Diagnostic sweep scope (full, database, network, compute).' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  scope?: string;
}
