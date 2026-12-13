// RESPONSIBILITY: Query DTO validation for superadmin-system-audit-logs.
// FLOW: HTTP Query -> ValidationPipe -> SuperadminSystemAuditLogsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class SuperadminSystemAuditLogsFilterDto {
  @ApiPropertyOptional({ enum: ['rag'], description: 'Optional response format.' })
  @IsOptional()
  @IsIn(['rag'])
  format?: 'rag';

  @ApiPropertyOptional({ description: 'Filter by operation/action name.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  action?: string;

  @ApiPropertyOptional({ description: 'Filter by actor UUID or identifier.' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  actorId?: string;

  @ApiPropertyOptional({ description: 'Filter by library UUID.' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Free-text search over operation, actor, resource, or detail.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 100, minimum: 1, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
