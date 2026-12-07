// RESPONSIBILITY: Standalone test harness for account-registration sub-module (Gate 8).
// FLOW: createAccountRegistrationHarness() -> Service + Repositories + Mapper
import type { DataSource } from 'typeorm';
import { PublicAuthRegistrationMapper } from '../../registration-mappers/public-auth-registration.mapper.ts';
import { PublicAuthRegistrationReadRepository } from '../../registration-repositories/public-auth-registration-read.repository.ts';
import { PublicAuthRegistrationWriteRepository } from '../../registration-repositories/public-auth-registration-write.repository.ts';
import { PublicAuthAccountRegistrationService } from '../../registration-services/public-auth-account-registration.service.ts';

export function createAccountRegistrationHarness(dataSource: DataSource) {
  const mapper = new PublicAuthRegistrationMapper();
  const readRepository = new PublicAuthRegistrationReadRepository(mapper);
  const writeRepository = new PublicAuthRegistrationWriteRepository(mapper);
  const service = new PublicAuthAccountRegistrationService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
