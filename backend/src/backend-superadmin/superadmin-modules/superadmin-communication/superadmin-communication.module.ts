// RESPONSIBILITY: Superadmin module artifact for superadmin-communication.module.ts.
import { Module } from '@nestjs/common';
import { CommunicationNoticesModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/communication-notices.module.js';

@Module({
  imports: [CommunicationNoticesModule],
  exports: [CommunicationNoticesModule],
})
export class SuperadminCommunicationModule {}
