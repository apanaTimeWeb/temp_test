// RESPONSIBILITY: Zod & class-validator request/query contracts for users-roles-permissions and users-security-accounts; validated at the HTTP/service boundary.
// FLOW: Services -> superadmin-users-roles-permissions-role-create-request.dto.ts

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { z } from 'zod';

export const SuperadminRoleCategorySchema = z.enum(['internal_platform', 'tenant_library', 'custom_staff']);
export const SuperadminRoleScopeSchema = z.enum(['platform_wide', 'tenant_all_branches', 'single_branch', 'custom_scope']);

export const SuperadminUsersRoleCreateSchema = z.object({
  name: z.string().trim().min(3).max(50),
  description: z.string().trim().min(5).max(200),
  roleCategory: SuperadminRoleCategorySchema.optional(),
  scope: SuperadminRoleScopeSchema.optional(),
  baseRoleKey: z.string().trim().optional(),
}).strict();

export const SuperadminUsersRolePermissionUpdateSchema = z.object({
  roleKey: z.string().trim().min(1),
  permissions: z.record(z.string(), z.record(z.string(), z.boolean())),
}).strict();

export const SuperadminUsersRolesListQuerySchema = z.object({
  format: z.enum(['json', 'rag']).optional(),
  search: z.string().trim().max(120).optional(),
  roleCategory: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const SuperadminUsersSecurityUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['all', 'active', 'locked']).optional().default('all'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const SuperadminAccountLockSchema = z.object({
  userId: z.string().trim().min(1),
  locked: z.boolean().optional(),
  reason: z.string().trim().max(500).optional(),
}).strict().superRefine((val, ctx) => {
  if (val.locked !== false && (!val.reason || val.reason.trim().length < 5)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Mandatory security lock reason must be at least 5 characters when locking an account' });
  }
});

export const SuperadminAccountTempElevationSchema = z.object({
  userId: z.string().trim().min(1),
  elevatedRole: z.string().trim().min(1),
  durationHours: z.coerce.number().int().min(1).max(168),
  justification: z.string().trim().min(5).max(500),
}).strict();

export const SuperadminAccountUserActionSchema = z.object({ userId: z.string().trim().min(1) }).strict();
export const SuperadminAccountSessionRevokeSchema = z.object({ userId: z.string().trim().min(1), sessionId: z.string().trim().min(1) }).strict();

export class SuperadminUsersRoleCreateRequestDto {
  @IsString() @MinLength(3) @MaxLength(50) declare name: string;
  @IsString() @MinLength(5) @MaxLength(200) declare description: string;
  @IsOptional() @IsIn(['internal_platform', 'tenant_library', 'custom_staff']) roleCategory?: string;
  @IsOptional() @IsIn(['platform_wide', 'tenant_all_branches', 'single_branch', 'custom_scope']) scope?: string;
  @IsOptional() @IsString() baseRoleKey?: string;
}

export class SuperadminUsersRolesListQueryDto {
  @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @IsString() @MaxLength(60) roleCategory?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit: number = 50;
}

export class SuperadminAccountTempElevationRequestDto {
  @IsString() @MinLength(1) declare userId: string;
  @IsString() @MinLength(1) declare elevatedRole: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(168) declare durationHours: number;
  @IsString() @MinLength(5) @MaxLength(500) declare justification: string;
}
