// RESPONSIBILITY: Framework-free domain rules/models for integrations-providers (metadata).
// FLOW: services/repositories -> superadmin-integrations-providers-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

// Pure candidate vocabulary validation, not a public DTO or provider authorization.
const categories = ['payment','messaging','email','storage','hardware','biometric'] as const;
const environments = ['Production','Sandbox'] as const;
const statuses = ['connected','disconnected','test_mode','degraded'] as const;
export function validateProviderMetadata(key: unknown, category: unknown, environment: unknown, status: unknown): void {
  if (typeof key !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(key)) throw new InternalServerErrorException('PROVIDER_KEY_INVALID');
  if (!categories.some(v => v === category)) throw new InternalServerErrorException('PROVIDER_CATEGORY_INVALID');
  if (!environments.some(v => v === environment)) throw new InternalServerErrorException('PROVIDER_ENVIRONMENT_INVALID');
  if (!statuses.some(v => v === status)) throw new InternalServerErrorException('PROVIDER_STATUS_INVALID');
}
