// RESPONSIBILITY: Validated DTOs for manager finance auto-suspend.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class ManagerAutoSuspendQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class ManagerAutoSuspendActionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
