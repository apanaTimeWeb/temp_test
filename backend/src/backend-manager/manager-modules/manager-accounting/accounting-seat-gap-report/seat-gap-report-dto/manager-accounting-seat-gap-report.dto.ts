// RESPONSIBILITY: Validated query DTO for manager seat gap revenue report.
// FLOW: ManagerAccountingSeatGapReportQueryController -> ManagerSeatGapReportQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerSeatGapReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerSeatGapStatusDto {
  @ApiProperty({ enum: ['vacant', 'maintenance'] })
  @IsString()
  @IsNotEmpty()
  @IsIn(['vacant', 'maintenance'])
  status!: 'vacant' | 'maintenance';
}
