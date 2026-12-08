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
  name?: string;
  role?: (typeof SUPERADMIN_USERS_ROLE_VALUES)[number];
  branch?: string;
  twoFactor?: boolean;
  status?: 'Active' | 'Locked' | 'Suspended';
}
