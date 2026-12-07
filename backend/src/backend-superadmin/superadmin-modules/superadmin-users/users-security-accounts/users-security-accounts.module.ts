import { Module } from '@nestjs/common';
import { SuperadminUsersSecurityAccountsController } from './security-accounts-controllers/superadmin-users-security-accounts.controller.ts';
import { SuperadminUsersSecurityAccountsGovernanceService } from './security-accounts-services/superadmin-users-security-accounts-governance.service.ts';

@Module({
  controllers: [SuperadminUsersSecurityAccountsController],
  providers: [SuperadminUsersSecurityAccountsGovernanceService],
  exports: [SuperadminUsersSecurityAccountsGovernanceService],
})
export class UsersSecurityAccountsModule {}
