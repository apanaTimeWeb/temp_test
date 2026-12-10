// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-support.
// FLOW: admin domain aggregator module -> SettingsSupportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSettingsSupportCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-controllers/admin-settings-support-command.controller.js';
import { AdminSettingsSupportQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-controllers/admin-settings-support-query.controller.js';
import { AdminSettingsSupportMapper } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';
import { AdminSettingsSupportReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.js';
import { AdminSettingsSupportWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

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
