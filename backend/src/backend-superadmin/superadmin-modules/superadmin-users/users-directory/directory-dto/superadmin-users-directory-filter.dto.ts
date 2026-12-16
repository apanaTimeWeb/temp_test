// RESPONSIBILITY: Request/response filter contract for users-directory.
// FLOW: SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import { SUPERADMIN_USERS_ROLE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';

export const SuperadminUsersDirectoryFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  role: z.enum([...SUPERADMIN_USERS_ROLE_VALUES, 'ALL', 'all']).optional(),
  status: z.enum(['Active', 'Locked', 'Suspended', 'ALL', 'all']).optional(),
  twoFactor: z.enum(['all', 'enabled', 'disabled']).optional(),
  branch: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  format: z.enum(['json', 'rag']).optional(),
});

export class SuperadminUsersDirectoryFilterDto {
  @ApiPropertyOptional()
  search?: string;
  @ApiPropertyOptional()
  role?: (typeof SUPERADMIN_USERS_ROLE_VALUES)[number] | 'ALL' | 'all';
  @ApiPropertyOptional()
  status?: 'Active' | 'Locked' | 'Suspended' | 'ALL' | 'all';
  @ApiPropertyOptional()
  twoFactor?: 'all' | 'enabled' | 'disabled';
  @ApiPropertyOptional()
  branch?: string;
  page = 1;
  limit = 20;
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}
