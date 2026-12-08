// RESPONSIBILITY: Extracts tenant UUID strictly from the x-library-id header.
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export const ManagerTenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<{
      headers?: Record<string, string | string[] | undefined>;
    }>();
    const raw = request?.headers?.['x-library-id'];
    return Array.isArray(raw) ? raw[0] : raw;
  },
);
