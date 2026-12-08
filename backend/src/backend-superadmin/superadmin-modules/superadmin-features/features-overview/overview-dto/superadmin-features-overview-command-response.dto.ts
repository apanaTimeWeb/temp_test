import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export class SuperadminFeaturesOverviewCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare moduleState: PlatformModuleStateRecord;
  declare eventType: string;
  declare occurredAt: string;
}
