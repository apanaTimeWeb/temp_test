import type { PlatformModuleStateRecord } from '../overview-types/superadmin-features-overview-types.ts';

export class SuperadminFeaturesOverviewCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare moduleState: PlatformModuleStateRecord;
  declare eventType: string;
  declare occurredAt: string;
}
