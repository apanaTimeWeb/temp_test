// RESPONSIBILITY: Standalone test harness for password-reset sub-module (Gate 8).
// FLOW: createPasswordResetHarness() -> Service + Repositories + Mapper

import { PublicAuthPasswordResetMapper } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-mappers/public-auth-password-reset.mapper.js';
import { PublicAuthPasswordResetReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-read.repository.js';
import { PublicAuthPasswordResetWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-write.repository.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';

import type { DataSource } from 'typeorm';

export function createPasswordResetHarness(dataSource: DataSource) {
  const mapper = new PublicAuthPasswordResetMapper();
  const readRepository = new PublicAuthPasswordResetReadRepository(mapper);
  const writeRepository = new PublicAuthPasswordResetWriteRepository();
  const service = new PublicAuthPasswordResetService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
