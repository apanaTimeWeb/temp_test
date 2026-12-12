// RESPONSIBILITY: Request/response contract for users-directory (user create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryUserCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_USERS_ROLE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';

export const SuperadminUsersDirectoryUserCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    username: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .regex(/^[A-Za-z0-9._-]+$/),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(30).optional(),
    role: z.enum(['Admin'], { message: 'Superadmin can only create Admin (Library Owner) accounts' }),
    libraryId: z.string().uuid().optional(),
    branch: z.string().trim().min(1).max(120),
    twoFactor: z.boolean(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[0-9]/, 'Password must include at least one number')
      .optional(),
  })
  .strict();

export class SuperadminUsersDirectoryUserCreateRequestDto {
  @ApiProperty()
  declare name: string;
  @ApiProperty()
  declare username: string;
  @ApiProperty()
  declare email: string;
  @ApiPropertyOptional()
  phone?: string;
  @ApiProperty({ enum: ['Admin'] })
  declare role: 'Admin';
  @ApiPropertyOptional({ format: 'uuid' })
  libraryId?: string;
  @ApiProperty()
  declare branch: string;
  @ApiProperty()
  declare twoFactor: boolean;
  @ApiPropertyOptional()
  password?: string;
}
