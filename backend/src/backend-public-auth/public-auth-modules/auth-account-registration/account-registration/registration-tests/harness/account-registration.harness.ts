// RESPONSIBILITY: Standalone test harness for account-registration sub-module (Gate 8).
// FLOW: createAccountRegistrationHarness() -> Service + Repositories + Mapper

import { PublicAuthRegistrationMapper } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';
import { PublicAuthRegistrationReadRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-read.repository.js';
import { PublicAuthRegistrationWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-write.repository.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';

import type { DataSource } from 'typeorm';

export function createAccountRegistrationHarness(dataSource: DataSource) {
  const mapper = new PublicAuthRegistrationMapper();
  const readRepository = new PublicAuthRegistrationReadRepository(mapper);
  const writeRepository = new PublicAuthRegistrationWriteRepository(mapper);
  const service = new PublicAuthAccountRegistrationService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
