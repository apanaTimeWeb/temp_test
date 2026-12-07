import { Module } from '@nestjs/common';
import { CommunicationNoticesModule } from './communication-notices/communication-notices.module.ts';

@Module({
  imports: [CommunicationNoticesModule],
  exports: [CommunicationNoticesModule],
})
export class SuperadminCommunicationModule {}
