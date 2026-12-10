// RESPONSIBILITY: Standalone test harness for password-recovery sub-module (Gate 8).
// FLOW: createPasswordRecoveryHarness() -> Service + Repositories + Mapper

import { PublicAuthPasswordRecoveryMapper } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-mappers/public-auth-password-recovery.mapper.js';
import { PublicAuthPasswordRecoveryReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-read.repository.js';
import { PublicAuthPasswordRecoveryWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-write.repository.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';

import type { DataSource } from 'typeorm';

export function createPasswordRecoveryHarness(dataSource: DataSource) {
  const mapper = new PublicAuthPasswordRecoveryMapper();
  const readRepository = new PublicAuthPasswordRecoveryReadRepository(mapper);
  const writeRepository = new PublicAuthPasswordRecoveryWriteRepository();
  const service = new PublicAuthPasswordRecoveryService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
