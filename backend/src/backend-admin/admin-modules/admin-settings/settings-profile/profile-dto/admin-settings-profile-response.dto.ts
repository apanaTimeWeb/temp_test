// RESPONSIBILITY: Response DTO for admin profile settings (Rule 116).
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileMapper | AdminSettingsProfileQueryController | AdminSettingsProfileService -> AdminSettingsProfileResponseDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminSettingsProfileSignedInAccountDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiPropertyOptional({ nullable: true })
  declare displayName: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare email: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare username: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare role: string | null;
}

export class AdminSettingsProfileResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare libraryId: string;

  @ApiProperty()
  declare libraryName: string;

  @ApiPropertyOptional({ nullable: true })
  declare initials: string | null;

  @ApiProperty()
  declare contactEmail: string;

  @ApiProperty()
  declare contactPhone: string;

  @ApiProperty()
  declare businessTimezone: string;

  @ApiProperty()
  declare currencyCode: string;

  @ApiPropertyOptional({ nullable: true })
  declare logoUrl: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare bio: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare licenseKey: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare saasSubscriptionStatus: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare saasPlanId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare saasSubscriptionId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare platformConfigDefaultId: string | null;

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;

  @ApiPropertyOptional({ type: () => AdminSettingsProfileSignedInAccountDto, nullable: true })
  declare signedInAccount?: AdminSettingsProfileSignedInAccountDto | null;
}

export class AdminSettingsProfileResponseListQueryDto extends PaginationQueryDto {}
