// RESPONSIBILITY: Response DTO for admin profile settings (Rule 116).
// FLOW: Mapper -> AdminSettingsProfileResponseDto -> ApiSuccess
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AdminSettingsProfileResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare gymId: string;

  @ApiProperty()
  declare libraryName: string;

  @ApiProperty()
  declare ownerName: string;

  @ApiPropertyOptional({ nullable: true })
  declare initials: string | null;

  @ApiProperty()
  declare email: string;

  @ApiProperty()
  declare phone: string;

  @ApiPropertyOptional({ nullable: true })
  declare address: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare bio: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare licenseKey: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare saasSubscriptionStatus: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare saasPlanId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare saasSubscriptionId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  declare platformConfigDefaultId: string | null;

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
}
