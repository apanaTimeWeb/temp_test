// RESPONSIBILITY: Standalone test harness for password-reset sub-module (Gate 8).
// FLOW: createPasswordResetHarness() -> Service + Repositories + Mapper
import type { DataSource } from 'typeorm';
import { PublicAuthPasswordResetMapper } from '../../reset-mappers/public-auth-password-reset.mapper.ts';
import { PublicAuthPasswordResetReadRepository } from '../../reset-repositories/public-auth-password-reset-read.repository.ts';
import { PublicAuthPasswordResetWriteRepository } from '../../reset-repositories/public-auth-password-reset-write.repository.ts';
import { PublicAuthPasswordResetService } from '../../reset-services/public-auth-password-reset.service.ts';

export function createPasswordResetHarness(dataSource: DataSource) {
  const mapper = new PublicAuthPasswordResetMapper();
  const readRepository = new PublicAuthPasswordResetReadRepository(mapper);
  const writeRepository = new PublicAuthPasswordResetWriteRepository();
  const service = new PublicAuthPasswordResetService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
