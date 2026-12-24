// RESPONSIBILITY: NestJS module wiring for superadmin-users.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminUsersModule -> controllers/providers

import { Module } from '@nestjs/common';

import { UsersDirectoryModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/users-directory.module.js';

@Module({
  imports: [
    UsersDirectoryModule,
  ],
  exports: [
    UsersDirectoryModule,
  ],
})
export class SuperadminUsersModule {}
