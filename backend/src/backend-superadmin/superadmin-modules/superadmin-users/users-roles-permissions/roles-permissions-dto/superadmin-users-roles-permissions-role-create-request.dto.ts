// RESPONSIBILITY: Request/response contract for users-roles-permissions (role create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsersRolesPermissionsRoleCreateService -> superadmin-users-roles-permissions-role-create-request.dto.ts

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
