// RESPONSIBILITY: Framework-free domain rules/models for features-overview (read model).
// FLOW: SuperadminFeaturesOverviewResponseMapper -> superadmin-features-overview-read-model.domain.ts

import type {
  FeaturesOverviewKpiSummary,
  PlatformModuleStateRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export function computeFeaturesOverviewKpiSummary(
  modules: readonly PlatformModuleStateRecord[],
): FeaturesOverviewKpiSummary {
  let platformEnabledCount = 0;
  let starterEnabledCount = 0;
  let professionalEnabledCount = 0;
  let enterpriseEnabledCount = 0;
  let customEnabledCount = 0;

  for (const mod of modules) {
    if (mod.platformDefault) platformEnabledCount += 1;
    if (mod.starterPlanAllowed) starterEnabledCount += 1;
    if (mod.professionalPlanAllowed) professionalEnabledCount += 1;
    if (mod.enterprisePlanAllowed) enterpriseEnabledCount += 1;
    if (mod.customPlanAllowed) customEnabledCount += 1;
  }

  return Object.freeze({
    totalModules: modules.length,
    platformEnabledCount,
    starterEnabledCount,
    professionalEnabledCount,
    enterpriseEnabledCount,
    customEnabledCount,
  });
}
