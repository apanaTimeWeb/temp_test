// RESPONSIBILITY: Zod request/query contracts for users-roles-permissions and users-security-accounts; validated at the HTTP/service boundary.
// FLOW: Services -> superadmin-users-roles-permissions-role-create-request.dto.ts

import { z } from 'zod';

export const SuperadminRoleCategorySchema = z.enum([
  'internal_platform',
  'tenant_library',
  'custom_staff',
]);

export const SuperadminRoleScopeSchema = z.enum([
  'platform_wide',
  'tenant_all_branches',
  'single_branch',
  'custom_scope',
]);

export const SuperadminUsersRoleCreateSchema = z
  .object({
    name: z.string().trim().min(3).max(50),
    description: z.string().trim().min(5).max(200),
    roleCategory: SuperadminRoleCategorySchema.optional(),
    scope: SuperadminRoleScopeSchema.optional(),
    baseRoleKey: z.string().trim().optional(),
  })
  .strict();

export const SuperadminUsersRolePermissionUpdateSchema = z
  .object({
    roleKey: z.string().trim().min(1),
    permissions: z.record(z.string(), z.record(z.string(), z.boolean())),
  })
  .strict();

export const SuperadminUsersRolesListQuerySchema = z.object({
  format: z.enum(['json', 'rag']).optional(),
  search: z.string().trim().max(120).optional(),
  roleCategory: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const SuperadminUsersSecurityUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['all', 'active', 'locked']).optional().default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const SuperadminAccountLockSchema = z
  .object({
    userId: z.string().trim().min(1),
    locked: z.boolean().optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    const isUnlocking = val.locked === false;
    if (!isUnlocking && (!val.reason || val.reason.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Mandatory security lock reason must be at least 5 characters when locking an account',
      });
    }
  });

export const SuperadminAccountTempElevationSchema = z
  .object({
    userId: z.string().trim().min(1),
    elevatedRole: z.string().trim().min(1),
    durationHours: z.coerce.number().int().min(1).max(168),
    justification: z.string().trim().min(5).max(500),
  })
  .strict();

export const SuperadminAccountUserActionSchema = z
  .object({
    userId: z.string().trim().min(1),
  })
  .strict();

export const SuperadminAccountSessionRevokeSchema = z
  .object({
    userId: z.string().trim().min(1),
    sessionId: z.string().trim().min(1),
  })
  .strict();
