// RESPONSIBILITY: Validated request DTO for updating admin profile settings (Rule 37, Rule 116).
// FLOW: HTTP Body -> AdminSettingsProfileUpdateRequestDto -> Controller -> Service
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class AdminSettingsProfileUpdateRequestDto {
  @ApiPropertyOptional({ example: 'Takshila Central Library', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare libraryName?: string;

  @ApiPropertyOptional({ example: 'Aarav Mehta', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare ownerName?: string;

  @ApiPropertyOptional({ example: 'owner@takshila.org', maxLength: 254 })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  declare email?: string;

  @ApiPropertyOptional({ example: '+91 9876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare phone?: string;

  @ApiPropertyOptional({ example: '42 MG Road, Lucknow', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  declare address?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare bio?: string;
}
