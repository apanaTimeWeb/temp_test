// RESPONSIBILITY: OpenAPI response DTOs for backup operations and schedules.
// FLOW: SuperadminBackupOperationsService -> Response DTOs

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Backup operation or schedule record returned by command and query endpoints.
 */
export class SuperadminBackupOperationsCommandResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'PLATFORM_FULL' })
  scope!: string;

  @ApiProperty({ example: 'QUEUED' })
  status!: string;

  @ApiProperty({ example: '2026-12-13T10:00:00.000Z' })
  createdAt!: string;

  @ApiPropertyOptional({ example: '00000000-0000-4000-8000-000000000001' })
  libraryId?: string;
}

/**
 * List response payload for backup operations and schedules.
 */
export class SuperadminBackupOperationsBackupSchedulesResponseDto {
  @ApiProperty({ example: 1 })
  total!: number;

  @ApiProperty({ type: [SuperadminBackupOperationsCommandResponseDto] })
  items!: SuperadminBackupOperationsCommandResponseDto[];
}
