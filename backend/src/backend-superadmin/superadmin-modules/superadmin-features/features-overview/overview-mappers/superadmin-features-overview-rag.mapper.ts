// RESPONSIBILITY: Pure mapping for features-overview (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminFeaturesOverviewPlatformModuleStateQueryService -> SuperadminFeaturesOverviewRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-module-state-response.dto.js';

export interface SuperadminFeaturesOverviewRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-features-overview';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly platformEnabledCount: number;
    readonly generatedAt: string;
  };
}

@Injectable()
export class SuperadminFeaturesOverviewRagMapper {
  toRagDocument(
    state: SuperadminFeaturesOverviewPlatformModuleStateResponseDto,
  ): SuperadminFeaturesOverviewRagDocument {
    const lines: string[] = [
      '# Superadmin Features & Module Governance',
      `- Total Modules: ${state.summary.totalModules} | Platform Enabled: ${state.summary.platformEnabledCount}`,
      `- Plan Matrix: Starter=${state.summary.starterEnabledCount}, Pro=${state.summary.professionalEnabledCount}, Enterprise=${state.summary.enterpriseEnabledCount}, Custom=${state.summary.customEnabledCount}`,
      '',
      '## Modules',
    ];
    for (const mod of state.items) {
      lines.push(
        `- [${mod.key}] ${mod.name} (${mod.category}) | Default=${mod.platformDefault} | Starter=${mod.starterPlanAllowed} | Pro=${mod.professionalPlanAllowed} | Ent=${mod.enterprisePlanAllowed} | Custom=${Boolean(mod.customPlanAllowed)}`,
      );
    }
    return {
      format: 'rag',
      module: 'superadmin-features-overview',
      document: lines.join('\n'),
      metadata: {
        total: state.total,
        platformEnabledCount: state.summary.platformEnabledCount,
        generatedAt: state.generatedAt,
      },
    };
  }
}
