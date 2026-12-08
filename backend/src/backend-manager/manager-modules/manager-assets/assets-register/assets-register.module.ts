// RESPONSIBILITY: Autonomous sub-module NestJS registration for assets-register (Rule 0A.2).
// FLOW: AssetsRegisterModule -> ManagerAssetsModule
import { Module } from '@nestjs/common';
import {
  ManagerAssetsRegisterCommandController,
  ManagerAssetsRegisterQueryController,
} from './register-controllers/manager-assets-register.controller.ts';
import { ManagerAssetsRegisterRepository } from './register-repositories/manager-assets-register.repository.ts';
import { ManagerAssetsRegisterService } from './register-services/manager-assets-register.service.ts';

@Module({
  controllers: [ManagerAssetsRegisterQueryController, ManagerAssetsRegisterCommandController],
  providers: [ManagerAssetsRegisterRepository, ManagerAssetsRegisterService],
  exports: [ManagerAssetsRegisterService],
})
export class AssetsRegisterModule {}
