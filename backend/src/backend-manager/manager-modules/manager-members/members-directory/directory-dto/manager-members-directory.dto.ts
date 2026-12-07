// RESPONSIBILITY: Validated DTOs for manager members directory queries and updates.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { MANAGER_MEMBERS_DIRECTORY_STATUSES } from '../directory-constants/manager-members-directory.constants.ts';

export class ManagerMembersDirectoryListQueryDto {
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
