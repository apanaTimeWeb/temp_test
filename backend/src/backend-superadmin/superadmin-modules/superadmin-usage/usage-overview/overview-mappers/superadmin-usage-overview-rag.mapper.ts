// RESPONSIBILITY: Pure mapping for usage-overview (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminUsageOverviewUsageListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-usage-list-response.dto.js';

export interface SuperadminUsageOverviewRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-usage-overview';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly exceededCount: number;
    readonly warningOrCriticalCount: number;
    readonly generatedAt: string;
  };
}

@Injectable()
export class SuperadminUsageOverviewRagMapper {
  toRagDocument(
    list: SuperadminUsageOverviewUsageListResponseDto,
  ): SuperadminUsageOverviewRagDocument {
    const lines: string[] = [
      '# Superadmin Usage & Limit Overview (Live Quotas Monitor)',
      `- Libraries: ${list.summary.totalLibraries} | Warning/Critical: ${list.summary.warningOrCriticalCount} | Exceeded: ${list.summary.exceededCount}`,
      `- Branches: ${list.summary.totalBranchesUsed}/${list.summary.totalBranchesLimit} | Members: ${list.summary.totalMembersUsed}/${list.summary.totalMembersLimit} | Seats: ${list.summary.totalSeatsUsed ?? 0}/${list.summary.totalSeatsLimit ?? 0} | Lockers: ${list.summary.totalLockersUsed ?? 0}/${list.summary.totalLockersLimit ?? 0}`,
      '',
      '## Libraries',
    ];
    for (let i = 0; i < list.items.length; i += 1) {
      const lib = list.items[i]!;
      lines.push(
        `- [tenant-${i + 1}] (${lib.planName}) | Policy: ${lib.overagePolicy} | Members: ${lib.memberUsage.current}/${lib.memberUsage.limit} (${lib.memberUsage.status}) | Storage: ${lib.storageUsage.current}/${lib.storageUsage.limit} GB`,
      );
    }
    return {
      format: 'rag',
      module: 'superadmin-usage-overview',
      document: lines.join('\n'),
      metadata: {
        total: list.total,
        exceededCount: list.summary.exceededCount,
        warningOrCriticalCount: list.summary.warningOrCriticalCount,
        generatedAt: list.generatedAt,
      },
    };
  }
}
