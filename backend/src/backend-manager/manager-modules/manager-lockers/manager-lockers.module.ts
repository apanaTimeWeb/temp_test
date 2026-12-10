// RESPONSIBILITY: Pure aggregator NestJS module for manager-lockers (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerLockersModule -> controllers/providers

import { Module } from '@nestjs/common';

import { LockersManagementModule } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/lockers-management.module.js';

@Module({
  imports: [LockersManagementModule],
  exports: [LockersManagementModule],
})
export class ManagerLockersModule {}
