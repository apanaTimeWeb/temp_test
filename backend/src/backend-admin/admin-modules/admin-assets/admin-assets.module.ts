import { Module } from '@nestjs/common';
import { AssetsRegisterModule } from '@/backend-admin/admin-modules/admin-assets/assets-register/assets-register.module.js';

@Module({
  imports: [AssetsRegisterModule],
  exports: [AssetsRegisterModule],
})
export class AdminAssetsDomainModule {}
