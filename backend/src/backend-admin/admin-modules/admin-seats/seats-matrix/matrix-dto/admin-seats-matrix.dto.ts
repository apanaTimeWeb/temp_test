// RESPONSIBILITY: Request DTO for updating seat status from matrix view.
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController | AdminSeatsMatrixService -> AdminSeatsMatrixStatusUpdateDto

import { ApiProperty } from '@nestjs/swagger';

import { IsIn } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const SEAT_MATRIX_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;

export class AdminSeatsMatrixStatusUpdateDto {
  @ApiProperty({ enum: SEAT_MATRIX_STATUS_VALUES })
  @IsIn(SEAT_MATRIX_STATUS_VALUES)
  declare status: (typeof SEAT_MATRIX_STATUS_VALUES)[number];
}

export class AdminSeatsMatrixListQueryDto extends PaginationQueryDto {}
