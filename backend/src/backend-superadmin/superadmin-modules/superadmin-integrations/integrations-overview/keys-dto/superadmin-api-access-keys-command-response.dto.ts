// RESPONSIBILITY: OpenAPI response DTOs for API access key commands and list responses.
// FLOW: SuperadminApiAccessKeysService -> DTOs

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_API_ACCESS_KEYS_STATUSES,
  type SuperadminApiAccessKeyStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';

/**
 * API access key metadata record returned by command and query endpoints.
 */
export class SuperadminApiAccessKeysCommandResponseDto {
  @ApiProperty({ description: 'Unique key UUID.', example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ description: 'Owning library identifier.', example: 'lib-1' })
  libraryId!: string;

  @ApiProperty({ description: 'Key label.', example: 'ERP Sync Key' })
  label!: string;

  @ApiProperty({ description: 'Non-secret key prefix.', example: 'libos_a1b2c3d4' })
  keyPrefix!: string;

  @ApiProperty({ description: 'Granted scopes.', type: [String], example: ['members:read'] })
  scopes!: readonly string[];

  @ApiProperty({ description: 'Lifecycle status.', enum: SUPERADMIN_API_ACCESS_KEYS_STATUSES, example: 'ACTIVE' })
  status!: SuperadminApiAccessKeyStatus;

  @ApiProperty({ description: 'ISO-8601 UTC creation timestamp.', example: '2026-12-13T10:00:00.000Z' })
  createdAt!: string;
}
