// RESPONSIBILITY: Request DTOs for creating, listing, and revoking blacklist entries (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-members-blacklist.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  BLACKLIST_BAN_DURATIONS_DTO,
  BLACKLIST_BAN_SCOPES,
  BLACKLIST_CATEGORIES_DTO,
  BLACKLIST_FORMATS,
  BLACKLIST_ISO_DATE_RE,
  BLACKLIST_STATUSES,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';

export class AdminMembersBlacklistCreateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiProperty({ example: 'Vikram Rajput', minLength: 2, maxLength: 120 })
  @IsString() @MinLength(2) @MaxLength(120)
  declare studentName: string;

  @ApiProperty({ example: '+91 90000 00001', maxLength: 32 })
  @IsString() @MinLength(7) @MaxLength(32)
  declare phone: string;

  @ApiProperty({ minLength: 5, maxLength: 2000 })
  @IsString() @MinLength(5) @MaxLength(2000)
  declare reason: string;

  @ApiPropertyOptional({ enum: BLACKLIST_CATEGORIES_DTO, default: 'OTHER' })
  @IsOptional() @IsIn(BLACKLIST_CATEGORIES_DTO)
  declare category?: string;

  @ApiPropertyOptional({ enum: BLACKLIST_BAN_SCOPES, default: 'BRANCH_SPECIFIC' })
  @IsOptional() @IsIn(BLACKLIST_BAN_SCOPES)
  declare banScope?: string;

  @ApiPropertyOptional({ enum: BLACKLIST_BAN_DURATIONS_DTO, default: 'PERMANENT' })
  @IsOptional() @IsIn(BLACKLIST_BAN_DURATIONS_DTO)
  declare banDuration?: string;

  @ApiPropertyOptional({ maxLength: 120, deprecated: true, description: 'Ignored; server uses verified JWT actorId.' })
  @IsOptional() @IsString() @MaxLength(120)
  declare blacklistedBy?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional() @IsString() @MaxLength(32)
  declare previousSeat?: string;

  @ApiPropertyOptional({ example: '2027-04-03', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(BLACKLIST_ISO_DATE_RE)
  declare banValidUntil?: string;

  @ApiPropertyOptional({ example: '2026-10-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(BLACKLIST_ISO_DATE_RE)
  declare incidentDate?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional() @IsString() @MaxLength(160)
  declare incidentLocation?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @IsString() @MaxLength(80)
  declare firRefNo?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  declare revokedSeat?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  declare revokedLocker?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  declare blockedBiometric?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  declare confiscatedDeposit?: boolean;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional() @IsString() @MaxLength(2000)
  declare incidentNotes?: string;
}

export class AdminMembersBlacklistListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: BLACKLIST_STATUSES })
  @IsOptional() @IsIn(BLACKLIST_STATUSES)
  declare status?: string;

  @ApiPropertyOptional({ enum: BLACKLIST_FORMATS })
  @IsOptional() @IsIn(BLACKLIST_FORMATS)
  declare format?: (typeof BLACKLIST_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;
}

export class AdminMembersBlacklistRevokeDto {
  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional() @IsString() @MaxLength(1000)
  declare pardonReason?: string;

  @ApiPropertyOptional({ maxLength: 120, deprecated: true, description: 'Ignored; server uses verified JWT actorId.' })
  @IsOptional() @IsString() @MaxLength(120)
  declare pardonedBy?: string;
}
