// RESPONSIBILITY: Request/response filter contract for users-directory (bounded pagination, strict Zod + class-validator).
// FLOW: SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_USERS_ROLE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';

export const SuperadminUsersDirectoryFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  role: z.enum([...SUPERADMIN_USERS_ROLE_VALUES, 'ALL', 'all']).optional(),
  status: z.enum(['Active', 'Locked', 'Suspended', 'ALL', 'all']).optional(),
  twoFactor: z.enum(['all', 'enabled', 'disabled']).optional(),
  branch: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export class SuperadminUsersDirectoryFilterDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([...SUPERADMIN_USERS_ROLE_VALUES, 'ALL', 'all'])
  role?: (typeof SUPERADMIN_USERS_ROLE_VALUES)[number] | 'ALL' | 'all';

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(['Active', 'Locked', 'Suspended', 'ALL', 'all'])
  status?: 'Active' | 'Locked' | 'Suspended' | 'ALL' | 'all';

  @ApiPropertyOptional({ enum: ['all', 'enabled', 'disabled'] })
  @IsOptional()
  @IsIn(['all', 'enabled', 'disabled'])
  twoFactor?: 'all' | 'enabled' | 'disabled';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  branch?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
