// RESPONSIBILITY: DTOs for admin security policy & fraud alerts (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class AdminSettingsSecurityPolicyUpsertDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare twoFactorRequired?: boolean;

  @ApiPropertyOptional({ default: 480, minimum: 5, maximum: 43200 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(43200)
  declare sessionTimeoutMinutes?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare ipWhitelistEnabled?: boolean;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare blockedIps?: string[];
}

export class AdminSettingsSecurityPolicyResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare gymId: string;

  @ApiProperty()
  declare twoFactorRequired: boolean;

  @ApiProperty()
  declare sessionTimeoutMinutes: number;

  @ApiProperty()
  declare ipWhitelistEnabled: boolean;

  @ApiProperty({ type: [String] })
  declare blockedIps: string[];

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
}
