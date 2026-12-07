// RESPONSIBILITY: Request DTOs for seats management (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class AdminSeatsCreateRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'A-01', minLength: 1, maxLength: 32 })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode: string;

  @ApiPropertyOptional({ example: 'Ground Floor', default: 'Ground Floor', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  declare floorLabel?: string;

  @ApiPropertyOptional({ enum: ['STANDARD', 'CABIN', 'POWER_DESK'], default: 'STANDARD' })
  @IsOptional()
  @IsIn(['STANDARD', 'CABIN', 'POWER_DESK'])
  declare seatType?: 'STANDARD' | 'CABIN' | 'POWER_DESK';
}

export class AdminSeatsUpdateRequestDto {
  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  declare floorLabel?: string;

  @ApiPropertyOptional({ enum: ['STANDARD', 'CABIN', 'POWER_DESK'] })
  @IsOptional()
  @IsIn(['STANDARD', 'CABIN', 'POWER_DESK'])
  declare seatType?: 'STANDARD' | 'CABIN' | 'POWER_DESK';

  @ApiPropertyOptional({ enum: ['WORKING', 'MAINTENANCE', 'BROKEN'] })
  @IsOptional()
  @IsIn(['WORKING', 'MAINTENANCE', 'BROKEN'])
  declare status?: 'WORKING' | 'MAINTENANCE' | 'BROKEN';

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  declare lastMaintenanceDate?: string;
}
