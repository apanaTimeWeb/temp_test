// RESPONSIBILITY: Query DTO validation for superadmin-system-health-overview.
// FLOW: HTTP Query -> ValidationPipe -> SuperadminSystemHealthOverviewQueryDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class SuperadminSystemHealthOverviewQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], description: 'Optional response format.' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
