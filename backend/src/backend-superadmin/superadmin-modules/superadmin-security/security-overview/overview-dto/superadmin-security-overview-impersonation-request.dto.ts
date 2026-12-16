// RESPONSIBILITY: Request DTO for starting an audited, time-limited admin impersonation session.
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService

import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class SuperadminSecurityOverviewImpersonationRequestDto {
  @ApiProperty({ description: 'Target admin or manager email address.' })
  @IsEmail()
  @MaxLength(200)
  targetEmail!: string;

  @ApiProperty({ description: 'Requested session duration in minutes (5 to 60).', minimum: 5, maximum: 60 })
  @IsInt()
  @Min(5)
  @Max(60)
  durationMinutes!: number;

  @ApiProperty({ description: 'Whether the impersonation session enforces read-only access.' })
  @IsBoolean()
  readOnly!: boolean;

  @ApiProperty({ description: 'Mandatory audit justification (minimum 10 characters).' })
  @IsString()
  @MinLength(10)
  @MaxLength(250)
  reason!: string;
}
