// RESPONSIBILITY: Validated DTOs for manager members directory queries and updates.
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryQueryController | ManagerMembersDirectoryRepository | ManagerMembersDirectoryService -> ManagerMembersDirectoryListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class UpdateManagerMemberStatusDto {
  @ApiProperty({ enum: MANAGER_MEMBERS_DIRECTORY_STATUSES })
  @IsIn(MANAGER_MEMBERS_DIRECTORY_STATUSES)
  status!: (typeof MANAGER_MEMBERS_DIRECTORY_STATUSES)[number];
}

export class UpdateManagerMemberProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;
}
