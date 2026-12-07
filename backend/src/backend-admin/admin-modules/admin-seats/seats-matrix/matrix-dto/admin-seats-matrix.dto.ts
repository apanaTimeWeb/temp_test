// RESPONSIBILITY: Request DTO for updating seat status from matrix view.
import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class AdminSeatsMatrixStatusUpdateDto {
  @ApiProperty({ enum: ['WORKING', 'MAINTENANCE', 'BROKEN'] })
  @IsIn(['WORKING', 'MAINTENANCE', 'BROKEN'])
  declare status: 'WORKING' | 'MAINTENANCE' | 'BROKEN';
}
