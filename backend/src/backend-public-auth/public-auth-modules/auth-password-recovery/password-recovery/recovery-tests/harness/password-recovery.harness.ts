// RESPONSIBILITY: Standalone test harness for password-recovery sub-module (Gate 8).
// FLOW: createPasswordRecoveryHarness() -> Service + Repositories + Mapper
import type { DataSource } from 'typeorm';
import { PublicAuthPasswordRecoveryMapper } from '../../recovery-mappers/public-auth-password-recovery.mapper.ts';
import { PublicAuthPasswordRecoveryReadRepository } from '../../recovery-repositories/public-auth-password-recovery-read.repository.ts';
import { PublicAuthPasswordRecoveryWriteRepository } from '../../recovery-repositories/public-auth-password-recovery-write.repository.ts';
import { PublicAuthPasswordRecoveryService } from '../../recovery-services/public-auth-password-recovery.service.ts';

export function createPasswordRecoveryHarness(dataSource: DataSource) {
  const mapper = new PublicAuthPasswordRecoveryMapper();
  const readRepository = new PublicAuthPasswordRecoveryReadRepository(mapper);
  const writeRepository = new PublicAuthPasswordRecoveryWriteRepository();
  const service = new PublicAuthPasswordRecoveryService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
