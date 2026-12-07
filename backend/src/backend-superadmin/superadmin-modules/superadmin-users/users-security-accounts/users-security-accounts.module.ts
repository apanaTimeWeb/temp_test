import { Module } from '@nestjs/common';
import { SuperadminUsersSecurityAccountsController } from './security-accounts-controllers/superadmin-users-security-accounts.controller.ts';
import { SuperadminUsersSecurityAccountsGovernanceRepository } from './security-accounts-repositories/superadmin-users-security-accounts-governance.repository.ts';
import { SuperadminUsersSecurityAccountsGovernanceService } from './security-accounts-services/superadmin-users-security-accounts-governance.service.ts';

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
