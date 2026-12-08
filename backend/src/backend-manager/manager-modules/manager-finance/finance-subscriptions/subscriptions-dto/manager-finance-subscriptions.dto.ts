// RESPONSIBILITY: Validated DTOs for manager member subscriptions.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class ManagerFinanceSubscriptionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class CancelManagerSubscriptionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
