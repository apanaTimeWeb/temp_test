import { Module } from '@nestjs/common';
import { RestoreOperationsModule } from './restore-operations/restore-operations.module.ts';

@Module({
  imports: [RestoreOperationsModule],
  exports: [RestoreOperationsModule],
})
export class SuperadminRestoreModule {}
