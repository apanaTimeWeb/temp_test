// RESPONSIBILITY: Validated DTOs for manager absentee report.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class ManagerAbsenteeReportQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  minDays?: number;
}

export class NotifyAbsenteeParentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  message?: string;
}
