// RESPONSIBILITY: Autonomous sub-module NestJS registration for assets-register (Rule 0A.2).
// FLOW: manager domain aggregator module -> AssetsRegisterModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAssetsRegisterQueryController } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-controllers/manager-assets-register-query.controller.js';
import { ManagerAssetsRegisterCommandController } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-controllers/manager-assets-register-command.controller.js';
import { ManagerAssetsRegisterReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.js';
import { ManagerAssetsRegisterRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.js';
import { ManagerAssetsRegisterService } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.js';

@Module({
  controllers: [ManagerAssetsRegisterQueryController, ManagerAssetsRegisterCommandController],
  providers: [ManagerAssetsRegisterReadRepository, ManagerAssetsRegisterRepository, ManagerAssetsRegisterService],
  exports: [ManagerAssetsRegisterService],
})
export class AssetsRegisterModule {}
