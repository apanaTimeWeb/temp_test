// RESPONSIBILITY: Autonomous sub-module NestJS registration for lockers-management (Rule 0A.2).
// FLOW: manager domain aggregator module -> LockersManagementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerLockersManagementQueryController } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-controllers/manager-lockers-management-query.controller.js';
import { ManagerLockersManagementCommandController } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-controllers/manager-lockers-management-command.controller.js';
import { ManagerLockersManagementRepository } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

@Module({
  controllers: [ManagerLockersManagementQueryController, ManagerLockersManagementCommandController],
  providers: [ManagerLockersManagementRepository, ManagerLockersManagementService],
  exports: [ManagerLockersManagementService],
})
export class LockersManagementModule {}
