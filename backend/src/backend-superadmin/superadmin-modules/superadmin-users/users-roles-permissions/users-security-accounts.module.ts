// RESPONSIBILITY: NestJS module wiring for users-security-accounts with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> UsersSecurityAccountsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminUsersSecurityAccountsController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-controllers/superadmin-users-security-accounts.controller.js';
import { SuperadminUsersSecurityAccountsGovernanceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminUsersSecurityAccountsController],
  providers: [
    SuperadminUsersSecurityAccountsGovernanceRepository,
    {
      provide: SuperadminUsersSecurityAccountsGovernanceService,
      useFactory: (repo: SuperadminUsersSecurityAccountsGovernanceRepository) =>
        new SuperadminUsersSecurityAccountsGovernanceService(repo),
      inject: [SuperadminUsersSecurityAccountsGovernanceRepository],
    },
  ],
  exports: [
    SuperadminUsersSecurityAccountsGovernanceRepository,
    SuperadminUsersSecurityAccountsGovernanceService,
  ],
})
export class UsersSecurityAccountsModule {}
