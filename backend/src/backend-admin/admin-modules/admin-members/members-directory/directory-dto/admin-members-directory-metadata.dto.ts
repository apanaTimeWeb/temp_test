// RESPONSIBILITY: Request/query DTOs for member metadata options and renewal reminders (AD-U17-B14, Rule 37).
// FLOW: AdminMembersDirectoryMetadataController | AdminMembersDirectoryMetadataService -> DTO validation

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import {
  MEMBER_METADATA_KINDS,
  MEMBER_REMINDER_CHANNELS,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

export type MemberMetadataKind = (typeof MEMBER_METADATA_KINDS)[number];
export type MemberReminderChannel = (typeof MEMBER_REMINDER_CHANNELS)[number];

export class AdminMemberMetadataKindQueryDto {
  @ApiPropertyOptional({ enum: MEMBER_METADATA_KINDS })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsIn(MEMBER_METADATA_KINDS)
  declare kind?: MemberMetadataKind;
}

export class AdminMemberMetadataOptionCreateDto {
  @ApiProperty({ enum: MEMBER_METADATA_KINDS })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsIn(MEMBER_METADATA_KINDS)
  declare kind: MemberMetadataKind;

  @ApiProperty({ example: 'Competitive Exam', minLength: 1, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  declare value: string;
}

export class AdminMemberRenewalRemindersQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;
}

export class AdminMemberRenewalReminderCreateDto {
  @ApiPropertyOptional({ enum: MEMBER_REMINDER_CHANNELS, default: 'WHATSAPP' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsIn(MEMBER_REMINDER_CHANNELS)
  declare channel?: MemberReminderChannel;
}
