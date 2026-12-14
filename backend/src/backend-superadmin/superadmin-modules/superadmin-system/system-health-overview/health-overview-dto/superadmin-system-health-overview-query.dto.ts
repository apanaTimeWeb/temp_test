// RESPONSIBILITY: Query DTO validation for superadmin-system-health-overview.
// FLOW: HTTP Query -> ValidationPipe -> SuperadminSystemHealthOverviewQueryDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class SuperadminSystemHealthOverviewQueryDto {
  @ApiPropertyOptional({ enum: ['rag'], description: 'Optional response format.' })
  @IsOptional()
  @IsIn(['rag'])
  format?: 'rag';
}
