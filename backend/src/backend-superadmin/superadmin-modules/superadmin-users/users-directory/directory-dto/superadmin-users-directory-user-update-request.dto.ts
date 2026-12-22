// RESPONSIBILITY: Request/response contract for users-directory (user update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: controllers/services -> SuperadminUsersDirectoryUserUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_USERS_ROLE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';

export const SuperadminUsersDirectoryUserUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    role: z.enum(SUPERADMIN_USERS_ROLE_VALUES).optional(),
    branch: z.string().trim().min(1).max(120).optional(),
    twoFactor: z.boolean().optional(),
    status: z.enum(['Active', 'Locked', 'Suspended']).optional(),
  })
  .strict();

export class SuperadminUsersDirectoryUserUpdateRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(SUPERADMIN_USERS_ROLE_VALUES)
  role?: (typeof SUPERADMIN_USERS_ROLE_VALUES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  branch?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  twoFactor?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(['Active', 'Locked', 'Suspended'])
  status?: 'Active' | 'Locked' | 'Suspended';
}
