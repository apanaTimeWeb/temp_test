import type {
  FeaturesOverviewKpiSummary,
  PlatformModuleStateRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export class SuperadminFeaturesOverviewPlatformModuleStateResponseDto {
  declare items: readonly PlatformModuleStateRecord[];
  declare total: number;
  declare summary: FeaturesOverviewKpiSummary;
  declare generatedAt: string;
}
