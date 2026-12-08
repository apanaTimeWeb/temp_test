// RESPONSIBILITY: Validated query DTO for manager seat gap revenue report.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsOptional, IsUUID } from 'class-validator';

export class ManagerSeatGapReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}
