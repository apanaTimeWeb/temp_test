import { Module } from '@nestjs/common';
import { AssetsRegisterModule } from './assets-register/assets-register.module.ts';

@Module({
  imports: [AssetsRegisterModule],
  exports: [AssetsRegisterModule],
})
export class AdminAssetsDomainModule {}
