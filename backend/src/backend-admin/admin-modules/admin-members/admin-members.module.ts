// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-members (Rule 2).
import { Module } from '@nestjs/common';
import { MembersBlacklistModule } from '@/backend-admin/admin-modules/admin-members/members-blacklist/members-blacklist.module.js';
import { MembersCouponsModule } from '@/backend-admin/admin-modules/admin-members/members-coupons/members-coupons.module.js';
import { MembersDirectoryModule } from '@/backend-admin/admin-modules/admin-members/members-directory/members-directory.module.js';
import { MembersEnquiriesModule } from '@/backend-admin/admin-modules/admin-members/members-enquiries/members-enquiries.module.js';
import { MembersPlansModule } from '@/backend-admin/admin-modules/admin-members/members-plans/members-plans.module.js';

@Module({
  imports: [MembersPlansModule, MembersCouponsModule, MembersEnquiriesModule, MembersDirectoryModule, MembersBlacklistModule],
  exports: [MembersPlansModule, MembersCouponsModule, MembersEnquiriesModule, MembersDirectoryModule, MembersBlacklistModule],
})
export class AdminMembersDomainModule {}
