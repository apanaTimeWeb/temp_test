// RESPONSIBILITY: Extracts verified TenantContext libraryId from JWT claims (Rule 0G, Rule 83).
// FLOW: callers in manager-core -> manager-tenant-id.decorator.ts

import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export interface ManagerTenantContext {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export const ManagerTenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<{
      tenantContext?: ManagerTenantContext;
      user?: { libraryId?: string; tenantId?: string };
    }>();
    return request?.tenantContext?.libraryId ?? request?.user?.libraryId ?? request?.user?.tenantId;
  },
);
