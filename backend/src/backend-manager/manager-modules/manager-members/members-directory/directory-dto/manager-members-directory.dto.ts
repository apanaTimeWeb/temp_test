// RESPONSIBILITY: Validated DTOs for manager members directory queries and updates.
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryQueryController | ManagerMembersDirectoryRepository | ManagerMembersDirectoryService -> ManagerMembersDirectoryListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_MEMBERS_DIRECTORY_STATUSES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';

export class ManagerMembersDirectoryListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_MEMBERS_DIRECTORY_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_MEMBERS_DIRECTORY_STATUSES)
  status?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerMemberStatusDto {
  @ApiProperty({ enum: MANAGER_MEMBERS_DIRECTORY_STATUSES })
  @IsIn(MANAGER_MEMBERS_DIRECTORY_STATUSES)
  status!: (typeof MANAGER_MEMBERS_DIRECTORY_STATUSES)[number];
}

export class UpdateManagerMemberProfileDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ maxLength: 24 })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  phone?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  email?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;
}
