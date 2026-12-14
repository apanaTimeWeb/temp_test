// RESPONSIBILITY: OpenAPI response DTO for listing superadmin API access keys.
// FLOW: SuperadminApiAccessKeysService.list -> SuperadminApiAccessKeysApiKeyListResponseDto

import { ApiProperty } from '@nestjs/swagger';

import { SuperadminApiAccessKeysCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-command-response.dto.js';

/**
 * List response payload for superadmin API access keys.
 */
export class SuperadminApiAccessKeysApiKeyListResponseDto {
  @ApiProperty({ description: 'Total matching API access keys.', example: 1 })
  total!: number;

  @ApiProperty({
    description: 'Matching API access key metadata records.',
    type: [SuperadminApiAccessKeysCommandResponseDto],
  })
  items!: SuperadminApiAccessKeysCommandResponseDto[];
}
