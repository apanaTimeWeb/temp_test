// RESPONSIBILITY: List query DTO for member directory (Rule 37, Rule 116).
// FLOW: controllers | services -> AdminMembersDirectoryListQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MEMBER_FORMATS,
  MEMBER_STATUSES,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

export class AdminMembersDirectoryListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: MEMBER_STATUSES })
  @IsOptional() @IsIn(MEMBER_STATUSES)
  declare status?: (typeof MEMBER_STATUSES)[number];

  @ApiPropertyOptional({ enum: MEMBER_FORMATS })
  @IsOptional() @IsIn(MEMBER_FORMATS)
  declare format?: (typeof MEMBER_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;
}
