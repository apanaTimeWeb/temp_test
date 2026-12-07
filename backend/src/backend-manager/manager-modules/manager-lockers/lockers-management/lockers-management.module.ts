// RESPONSIBILITY: Autonomous sub-module NestJS registration for lockers-management (Rule 0A.2).
// FLOW: LockersManagementModule -> ManagerLockersModule
import { Module } from '@nestjs/common';
import {
  ManagerLockersManagementCommandController,
  ManagerLockersManagementQueryController,
} from './management-controllers/manager-lockers-management.controller.ts';
import { ManagerLockersManagementRepository } from './management-repositories/manager-lockers-management.repository.ts';
import { ManagerLockersManagementService } from './management-services/manager-lockers-management.service.ts';

@Module({
  controllers: [ManagerLockersManagementQueryController, ManagerLockersManagementCommandController],
  providers: [ManagerLockersManagementRepository, ManagerLockersManagementService],
  exports: [ManagerLockersManagementService],
})
export class LockersManagementModule {}
