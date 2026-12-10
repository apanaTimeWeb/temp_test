// RESPONSIBILITY: Pure aggregator NestJS module for manager-members (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerMembersModule -> controllers/providers

import { Module } from '@nestjs/common';

import { MembersAlumniModule } from '@/backend-manager/manager-modules/manager-members/members-alumni/members-alumni.module.js';
import { MembersDirectoryModule } from '@/backend-manager/manager-modules/manager-members/members-directory/members-directory.module.js';
import { MembersEnquiriesModule } from '@/backend-manager/manager-modules/manager-members/members-enquiries/members-enquiries.module.js';
import { MembersGroupAdmissionModule } from '@/backend-manager/manager-modules/manager-members/members-group-admission/members-group-admission.module.js';
import { MembersIdCardGeneratorModule } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/members-id-card-generator.module.js';
import { MembersNewAdmissionModule } from '@/backend-manager/manager-modules/manager-members/members-new-admission/members-new-admission.module.js';
import { MembersReferralBonusModule } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/members-referral-bonus.module.js';

@Module({
  imports: [MembersAlumniModule, MembersDirectoryModule, MembersEnquiriesModule, MembersGroupAdmissionModule, MembersIdCardGeneratorModule, MembersNewAdmissionModule, MembersReferralBonusModule],
  exports: [MembersAlumniModule, MembersDirectoryModule, MembersEnquiriesModule, MembersGroupAdmissionModule, MembersIdCardGeneratorModule, MembersNewAdmissionModule, MembersReferralBonusModule],
})
export class ManagerMembersModule {}
