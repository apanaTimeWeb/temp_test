// RESPONSIBILITY: Standalone test harness for sign-in sub-module (Gate 8).
// FLOW: createSignInHarness() -> PublicAuthSignInService + Repositories + Mapper
import type { DataSource } from 'typeorm';
import { PublicAuthSignInMapper } from '../../sign-in-mappers/public-auth-sign-in.mapper.ts';
import { PublicAuthSignInReadRepository } from '../../sign-in-repositories/public-auth-sign-in-read.repository.ts';
import { PublicAuthSignInWriteRepository } from '../../sign-in-repositories/public-auth-sign-in-write.repository.ts';
import { PublicAuthSignInService } from '../../sign-in-services/public-auth-sign-in.service.ts';

export function createSignInHarness(dataSource: DataSource) {
  const mapper = new PublicAuthSignInMapper();
  const readRepository = new PublicAuthSignInReadRepository(mapper);
  const writeRepository = new PublicAuthSignInWriteRepository();
  const service = new PublicAuthSignInService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
