// RESPONSIBILITY: NestJS module wiring for users-security-accounts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> UsersSecurityAccountsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminUsersSecurityAccountsController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-controllers/superadmin-users-security-accounts.controller.js';
import { SuperadminUsersSecurityAccountsGovernanceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

@Module({
  controllers: [SuperadminUsersSecurityAccountsController],
  providers: [
    SuperadminUsersSecurityAccountsGovernanceRepository,
    SuperadminUsersSecurityAccountsGovernanceService,
  ],
  exports: [
    SuperadminUsersSecurityAccountsGovernanceRepository,
    SuperadminUsersSecurityAccountsGovernanceService,
  ],
})
export class UsersSecurityAccountsModule {}
