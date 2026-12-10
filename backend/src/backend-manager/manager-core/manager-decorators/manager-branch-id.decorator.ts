// RESPONSIBILITY: Resolves and enforces trusted branch scope from verified JWT tenantContext (Rule 0G, ISSUE-015+).
// FLOW: HTTP request -> resolveVerifiedBranchId / @ManagerBranchId -> Controller -> Service

import { ForbiddenException, createParamDecorator, type ExecutionContext } from '@nestjs/common';

/**
 * Resolves the authoritative branchId for a Manager request.
 * If the verified JWT carries a `branchId`, any conflicting client-supplied `branchId` is rejected with 403.
 */
export function resolveVerifiedBranchId(
  request: { tenantContext?: { branchId?: string }; user?: { branchId?: string } } | undefined,
  clientBranchId?: string,
): string | undefined {
  const jwtBranchId = request?.tenantContext?.branchId ?? request?.user?.branchId;
  if (jwtBranchId) {
    if (clientBranchId && clientBranchId.trim().toLowerCase() !== jwtBranchId.toLowerCase()) {
      throw new ForbiddenException('AUTH.BRANCH_SCOPE.FORBIDDEN');
    }
    return jwtBranchId;
  }
  return clientBranchId;
}

export const ManagerBranchId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string | undefined => {
  const req = ctx.switchToHttp().getRequest<{ tenantContext?: { branchId?: string }; user?: { branchId?: string } }>();
  return req?.tenantContext?.branchId ?? req?.user?.branchId;
});
