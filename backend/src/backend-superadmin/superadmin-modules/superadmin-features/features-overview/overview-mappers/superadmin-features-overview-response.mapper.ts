import { Injectable } from '@nestjs/common';
import { computeFeaturesOverviewKpiSummary } from '../overview-domain/superadmin-features-overview-read-model.domain.ts';
import type { SuperadminFeaturesOverviewCommandResponseDto } from '../overview-dto/superadmin-features-overview-command-response.dto.ts';
import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '../overview-dto/superadmin-features-overview-platform-module-state-response.dto.ts';
import type { PlatformModuleStateRecord } from '../overview-types/superadmin-features-overview-types.ts';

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
