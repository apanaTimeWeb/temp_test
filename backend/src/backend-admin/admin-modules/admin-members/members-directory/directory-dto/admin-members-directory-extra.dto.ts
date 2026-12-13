// RESPONSIBILITY: Request DTOs for member directory CRUD (Rule 37, Rule 116).
// FLOW: controllers/services -> AdminMembersDirectoryListQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersDirectoryListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'])
  declare status?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'BLOCKED' | 'PENDING';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
