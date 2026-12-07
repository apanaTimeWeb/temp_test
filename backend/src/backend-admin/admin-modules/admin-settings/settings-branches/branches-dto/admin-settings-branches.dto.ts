// RESPONSIBILITY: Request & response DTOs for branch settings (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class AdminSettingsBranchUpsertRequestDto {
  @ApiPropertyOptional({ example: '06:00 AM - 11:00 PM', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare workingHours?: string;

  @ApiPropertyOptional({ example: 'None', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare weeklyHoliday?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  declare qrCheckInEnabled?: boolean;

  @ApiPropertyOptional({ default: 7, minimum: 1, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  declare seatAutoReleaseDays?: number;
}

export class AdminSettingsBranchResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare gymId: string;

  @ApiProperty({ format: 'uuid' })
  declare branchId: string;

  @ApiProperty()
  declare workingHours: string;

  @ApiProperty()
  declare weeklyHoliday: string;

  @ApiProperty()
  declare qrCheckInEnabled: boolean;

  @ApiProperty()
  declare seatAutoReleaseDays: number;

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
}
