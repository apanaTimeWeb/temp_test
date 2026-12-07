// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-members (Rule 2).
import { Module } from '@nestjs/common';
import { MembersBlacklistModule } from './members-blacklist/members-blacklist.module.ts';
import { MembersCouponsModule } from './members-coupons/members-coupons.module.ts';
import { MembersDirectoryModule } from './members-directory/members-directory.module.ts';
import { MembersEnquiriesModule } from './members-enquiries/members-enquiries.module.ts';
import { MembersPlansModule } from './members-plans/members-plans.module.ts';

@Module({
  imports: [MembersPlansModule, MembersCouponsModule, MembersEnquiriesModule, MembersDirectoryModule, MembersBlacklistModule],
  exports: [MembersPlansModule, MembersCouponsModule, MembersEnquiriesModule, MembersDirectoryModule, MembersBlacklistModule],
})
export class AdminMembersDomainModule {}
