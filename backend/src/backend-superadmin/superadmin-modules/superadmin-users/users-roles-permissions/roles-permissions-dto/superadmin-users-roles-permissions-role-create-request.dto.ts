// RESPONSIBILITY: Superadmin module artifact for superadmin-users-roles-permissions-role-create-request.dto.ts.
import { z } from 'zod';

export const SuperadminUsersRoleCreateSchema = z
  .object({
    name: z.string().trim().min(3).max(50),
    description: z.string().trim().min(5).max(200),
    baseRoleKey: z.string().trim().optional(),
  })
  .strict();

export const SuperadminUsersRolePermissionUpdateSchema = z
  .object({
    roleKey: z.string().trim().min(1),
    permissions: z.record(z.string(), z.record(z.string(), z.boolean())),
  })
  .strict();
