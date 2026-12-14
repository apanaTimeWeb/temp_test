// RESPONSIBILITY: Query filter DTO for listing superadmin API access keys.
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminApiAccessKeysFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import {
  SUPERADMIN_API_ACCESS_KEYS_STATUSES,
  type SuperadminApiAccessKeyStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';

/**
 * Query filter DTO for listing API access keys.
 */
export class SuperadminApiAccessKeysFilterDto {
  @ApiPropertyOptional({ description: 'Filter keys by library identifier.', example: 'lib-1' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  libraryId?: string;

  @ApiPropertyOptional({
    description: 'Filter keys by lifecycle status.',
    enum: SUPERADMIN_API_ACCESS_KEYS_STATUSES,
    example: 'ACTIVE',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_API_ACCESS_KEYS_STATUSES)
  status?: SuperadminApiAccessKeyStatus;

  @ApiPropertyOptional({
    description: 'Optional response format selector (e.g. rag for markdown projection).',
    enum: ['json', 'rag'],
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
