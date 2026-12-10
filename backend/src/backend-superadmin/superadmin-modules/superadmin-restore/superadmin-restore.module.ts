// RESPONSIBILITY: Superadmin module artifact for superadmin-restore.module.ts.
import { Module } from '@nestjs/common';
import { RestoreOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/restore-operations.module.js';

@Module({
  imports: [RestoreOperationsModule],
  exports: [RestoreOperationsModule],
})
export class SuperadminRestoreModule {}
