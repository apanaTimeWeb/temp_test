// RESPONSIBILITY: Request DTO for issuing a new API access key.
// FLOW: HTTP POST -> SuperadminValidationPipe -> SuperadminApiAccessKeysApiKeyCreateRequestDto

import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsString, MaxLength, MinLength } from 'class-validator';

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
}
