// RESPONSIBILITY: Request DTO for issuing a new API access key.
// FLOW: HTTP POST -> SuperadminValidationPipe -> SuperadminApiAccessKeysApiKeyCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/**
 * Request body DTO for issuing a new superadmin-managed API access key.
 */
export class SuperadminApiAccessKeysApiKeyCreateRequestDto {
  @ApiProperty({ description: 'Target library identifier.', example: 'lib-1' })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  libraryId!: string;

  @ApiProperty({ description: 'Human-readable key label.', example: 'ERP Sync Key' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  label!: string;

  @ApiProperty({ description: 'Granted API key scopes.', example: ['members:read'], type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  scopes!: string[];

  @ApiPropertyOptional({ description: 'Optional IP/CIDR allowlist entries (max 128).', type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(128)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(64, { each: true })
  ipAllowlist?: string[];

  @ApiPropertyOptional({ description: 'Optional per-key requests-per-minute limit (10..50000).', example: 600 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(50000)
  rateLimitRpm?: number;
}
