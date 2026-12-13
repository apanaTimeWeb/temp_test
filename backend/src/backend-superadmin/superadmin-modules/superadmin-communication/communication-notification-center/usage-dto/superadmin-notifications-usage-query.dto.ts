// RESPONSIBILITY: Validated query DTO for notifications-usage endpoint.
// FLOW: HTTP query -> ValidationPipe -> SuperadminNotificationsUsageQueryDto -> SuperadminNotificationsUsageController

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class SuperadminNotificationsUsageQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ minimum: 1, maximum: 365, description: 'Optional trailing day window for usage aggregation.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  days?: number;
}
