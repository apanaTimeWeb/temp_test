// RESPONSIBILITY: Validated DTOs for manager member ID card generator.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class ManagerIdCardListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;
}

export class GenerateManagerIdCardDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateCode?: string;
}
