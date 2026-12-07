import type {
  FeaturesOverviewKpiSummary,
  PlatformModuleStateRecord,
} from '../overview-types/superadmin-features-overview-types.ts';

export class SuperadminFeaturesOverviewPlatformModuleStateResponseDto {
  declare items: readonly PlatformModuleStateRecord[];
  declare total: number;
  declare summary: FeaturesOverviewKpiSummary;
  declare generatedAt: string;
}
