import { Module } from '@nestjs/common';
import {
  AdminAssetsRegisterCommandController,
  AdminAssetsRegisterQueryController,
} from './register-controllers/admin-assets-register.controller.ts';
import { AdminAssetsRegisterRepository } from './register-repositories/admin-assets-register.repository.ts';
import { AdminAssetsRegisterService } from './register-services/admin-assets-register.service.ts';

@Module({
  controllers: [AdminAssetsRegisterQueryController, AdminAssetsRegisterCommandController],
  providers: [AdminAssetsRegisterRepository, AdminAssetsRegisterService],
  exports: [AdminAssetsRegisterService],
})
export class AssetsRegisterModule {}
