// RESPONSIBILITY: Standalone test harness for sign-in sub-module (Gate 8).
// FLOW: createSignInHarness() -> PublicAuthSignInService + Repositories + Mapper

import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { DataSource } from 'typeorm';

export function createSignInHarness(dataSource: DataSource) {
  const mapper = new PublicAuthSignInMapper();
  const readRepository = new PublicAuthSignInReadRepository(mapper);
  const writeRepository = new PublicAuthSignInWriteRepository();
  const service = new PublicAuthSignInService(dataSource, readRepository, writeRepository, mapper);
  return { service, readRepository, writeRepository, mapper };
}
