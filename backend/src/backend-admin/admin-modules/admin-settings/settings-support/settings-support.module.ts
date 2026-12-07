// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-support.
import { Module } from '@nestjs/common';
import { AdminSettingsSupportCommandController } from './support-controllers/admin-settings-support-command.controller.ts';
import { AdminSettingsSupportQueryController } from './support-controllers/admin-settings-support-query.controller.ts';
import { AdminSettingsSupportMapper } from './support-mappers/admin-settings-support.mapper.ts';
import { AdminSettingsSupportReadRepository } from './support-repositories/admin-settings-support-read.repository.ts';
import { AdminSettingsSupportWriteRepository } from './support-repositories/admin-settings-support-write.repository.ts';
import { AdminSettingsSupportService } from './support-services/admin-settings-support.service.ts';

@Module({
  controllers: [AdminSettingsSupportQueryController, AdminSettingsSupportCommandController],
  providers: [
    AdminSettingsSupportMapper,
    AdminSettingsSupportReadRepository,
    AdminSettingsSupportWriteRepository,
    AdminSettingsSupportService,
  ],
  exports: [AdminSettingsSupportService],
})
export class SettingsSupportModule {}
