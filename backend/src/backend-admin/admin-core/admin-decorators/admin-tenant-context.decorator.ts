// RESPONSIBILITY: Extracts verified TenantContext (libraryId, branchId, actorId, roles) from JWT claims (Rule 0G, Rule 83).
// FLOW: callers in admin-core -> admin-tenant-context.decorator.ts

import { ForbiddenException, createParamDecorator, type ExecutionContext } from '@nestjs/common';

export interface AdminTenantContext {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export function resolveAuthorizedBranchId(
  tenantContext: AdminTenantContext | undefined,
  requestedBranchId?: string,
): string | undefined {
  const scoped = tenantContext?.branchId?.trim();
  const requested = requestedBranchId?.trim();
  if (scoped) {
    if (requested && requested.toLowerCase() !== scoped.toLowerCase()) {
      throw new ForbiddenException('AUTH.BRANCH_CONTEXT.FORBIDDEN');
    }
    return scoped;
  }
  return requested || undefined;
}

export const AdminTenantScope = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AdminTenantContext | undefined => {
    const request = ctx.switchToHttp().getRequest<{
      tenantContext?: AdminTenantContext;
    }>();
    return request?.tenantContext;
  },
);

export const AdminTenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<{
      tenantContext?: AdminTenantContext;
      user?: { libraryId?: string; tenantId?: string };
    }>();
    return request?.tenantContext?.libraryId ?? request?.user?.libraryId ?? request?.user?.tenantId;
  },
);
