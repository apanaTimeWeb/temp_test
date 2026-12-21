// RESPONSIBILITY: Standalone test harness for sign-in sub-module (Gate 8).
// FLOW: createSignInHarness() -> PublicAuthSignInService + SessionRefreshService + Repositories + Mapper

import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInSessionReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-session-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import { PublicAuthSignInSessionRefreshService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in-session-refresh.service.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';

export function createSignInHarness(dataSource: DataSource, configService?: ConfigService) {
  const mapper = new PublicAuthSignInMapper();
  const readRepository = new PublicAuthSignInReadRepository(mapper);
  const sessionReadRepository = new PublicAuthSignInSessionReadRepository();
  const writeRepository = new PublicAuthSignInWriteRepository();
  const sessionRefreshService = new PublicAuthSignInSessionRefreshService(
    dataSource,
    readRepository,
    writeRepository,
    mapper,
    configService,
    undefined,
    sessionReadRepository,
  );
  const service = new PublicAuthSignInService(
    dataSource,
    readRepository,
    writeRepository,
    mapper,
    configService,
    undefined,
    sessionRefreshService,
    sessionReadRepository,
  );
  return { service, sessionRefreshService, readRepository, sessionReadRepository, writeRepository, mapper };
}
