// RESPONSIBILITY: Request DTO for 6-digit TOTP verification on MFA enable/disable routes (AD-U05-B01).
// FLOW: AdminSettingsSecurityMfaController | AdminSettingsSecurityMfaService -> AdminSettingsSecurityMfaCodeDto

import { ApiProperty } from '@nestjs/swagger';

import { IsString, Matches } from 'class-validator';

export class AdminSettingsSecurityMfaCodeDto {
  @ApiProperty({ example: '123456', pattern: '^\\d{6}$', description: '6-digit TOTP code from authenticator app' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'TOTP code must be exactly 6 digits' })
  declare code: string;
}
