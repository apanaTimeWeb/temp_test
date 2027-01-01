// RESPONSIBILITY: Request/response contract for users-directory (user create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryUserCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { z } from 'zod';

const OPTIONAL_PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

function isValidOptionalPhone(val: string | undefined): boolean {
  if (!val || val.trim() === '') return true;
  if (!OPTIONAL_PHONE_REGEX.test(val)) return false;
  const digits = val.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return false;
  return !/^(\d)\1+$/.test(digits);
}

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
    phone: z
      .string()
      .trim()
      .max(30)
      .refine(isValidOptionalPhone, 'Phone number must contain 7-15 valid digits')
      .optional(),
    role: z.enum(['Admin'], { message: 'Superadmin can only create Admin (Library Owner) accounts' }),
    libraryId: z.string().uuid().optional(),
    branch: z.string().trim().min(1).max(120),
    twoFactor: z.boolean(),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[0-9]/, 'Password must include at least one number')
      .optional(),
  })
  .strict();

export class SuperadminUsersDirectoryUserCreateRequestDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  declare name: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  @Matches(/^[A-Za-z0-9._-]+$/)
  declare username: string;

  @ApiProperty()
  @IsEmail()
  @MaxLength(254)
  declare email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiProperty({ enum: ['Admin'] })
  @IsIn(['Admin'])
  declare role: 'Admin';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  declare branch: string;

  @ApiProperty()
  @IsBoolean()
  declare twoFactor: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/)
  @Matches(/[0-9]/)
  password?: string;
}
