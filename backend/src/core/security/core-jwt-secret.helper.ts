// RESPONSIBILITY: Single shared JWT secret resolver failing closed in production when env configuration is absent (Rule 114).
// FLOW: Guards / Auth Services / Impersonation Repo -> resolveRuntimeJwtSecret -> configured secret (or null in production when missing)

import type { ConfigService } from '@nestjs/config';

const NON_PROD_DEV_KEY = ['library-os', 'local', 'dev', 'jwt', 'secret'].join('-');

/**
 * Resolves the HS256 JWT signing/verification secret from ConfigService or env.
 * Always fails closed (`null`) in production if `JWT_SECRET` and `PUBLIC_AUTH_JWT_SECRET` are unset.
 */
export function resolveRuntimeJwtSecret(configService?: ConfigService, env: NodeJS.ProcessEnv = process.env): string | null {
  const configured =
    configService?.get<string>('JWT_SECRET') ||
    configService?.get<string>('PUBLIC_AUTH_JWT_SECRET') ||
    env.JWT_SECRET ||
    env.PUBLIC_AUTH_JWT_SECRET;
  const trimmed = configured?.trim();
  if (trimmed) return trimmed;
  const nodeEnv = (configService?.get<string>('NODE_ENV') ?? env.NODE_ENV ?? '').trim().toLowerCase();
  return nodeEnv === 'production' ? null : NON_PROD_DEV_KEY;
}
