// RESPONSIBILITY: Pure aggregator NestJS module for manager-members (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerMembersModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { MembersAlumniModule } from './members-alumni/members-alumni.module.ts';
import { MembersDirectoryModule } from './members-directory/members-directory.module.ts';
import { MembersEnquiriesModule } from './members-enquiries/members-enquiries.module.ts';
import { MembersGroupAdmissionModule } from './members-group-admission/members-group-admission.module.ts';
import { MembersIdCardGeneratorModule } from './members-id-card-generator/members-id-card-generator.module.ts';
import { MembersNewAdmissionModule } from './members-new-admission/members-new-admission.module.ts';
import { MembersReferralBonusModule } from './members-referral-bonus/members-referral-bonus.module.ts';

@Module({
  imports: [MembersAlumniModule, MembersDirectoryModule, MembersEnquiriesModule, MembersGroupAdmissionModule, MembersIdCardGeneratorModule, MembersNewAdmissionModule, MembersReferralBonusModule],
  exports: [MembersAlumniModule, MembersDirectoryModule, MembersEnquiriesModule, MembersGroupAdmissionModule, MembersIdCardGeneratorModule, MembersNewAdmissionModule, MembersReferralBonusModule],
})
export class ManagerMembersModule {}
