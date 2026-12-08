// RESPONSIBILITY: Request DTO for updating seat status from matrix view.
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsIn } from 'class-validator';

const SEAT_MATRIX_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;

export class AdminSeatsMatrixStatusUpdateDto {
  @ApiProperty({ enum: SEAT_MATRIX_STATUS_VALUES })
  @IsIn(SEAT_MATRIX_STATUS_VALUES)
  declare status: (typeof SEAT_MATRIX_STATUS_VALUES)[number];
}

export class AdminSeatsMatrixListQueryDto extends PaginationQueryDto {}
