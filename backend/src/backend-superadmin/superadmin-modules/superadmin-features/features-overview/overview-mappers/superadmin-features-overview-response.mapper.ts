// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-response.mapper.ts.
import { Injectable } from '@nestjs/common';
import { computeFeaturesOverviewKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-read-model.domain.js';
import type { SuperadminFeaturesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-command-response.dto.js';
import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-module-state-response.dto.js';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

@Injectable()
export class SuperadminFeaturesOverviewResponseMapper {
  toStateResponse(
    items: readonly PlatformModuleStateRecord[],
    allItems?: readonly PlatformModuleStateRecord[],
  ): SuperadminFeaturesOverviewPlatformModuleStateResponseDto {
    return {
      items,
      total: items.length,
      summary: computeFeaturesOverviewKpiSummary(allItems ?? items),
      generatedAt: new Date().toISOString(),
    };
  }

  toCommandResponse(input: {
    operation: string;
    moduleState: PlatformModuleStateRecord;
    eventType: string;
  }): SuperadminFeaturesOverviewCommandResponseDto {
    return {
      success: true,
      operation: input.operation,
      moduleState: input.moduleState,
      eventType: input.eventType,
      occurredAt: new Date().toISOString(),
    };
  }
}
