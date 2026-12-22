// RESPONSIBILITY: Pure mapping for usage-quota-requests (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestListQueryService -> SuperadminUsageQuotaRequestsRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminUsageQuotaRequestsQuotaRequestListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.js';

export interface SuperadminUsageQuotaRequestsRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-usage-quota-requests';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly pendingCount: number;
    readonly totalAddonMrrInr: number;
    readonly generatedAt: string;
  };
}

function sanitizeRagCell(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/\|/g, '/').trim();
}

@Injectable()
export class SuperadminUsageQuotaRequestsRagMapper {
  toRagDocument(
    list: SuperadminUsageQuotaRequestsQuotaRequestListResponseDto,
  ): SuperadminUsageQuotaRequestsRagDocument {
    const lines: string[] = [
      '# Superadmin Usage Quota Increase Requests',
      `- Total: ${list.summary.totalRequests} | Pending: ${list.summary.pendingCount} | Approved: ${list.summary.approvedCount} | Rejected: ${list.summary.rejectedCount}`,
      `- Quoted Addon MRR from Approved Requests (INR, pending plan update): ${list.summary.totalAddonMrrInr}`,
      '',
      '## Requests',
    ];
    for (const req of list.items) {
      lines.push(
        `- [${sanitizeRagCell(req.id)}] ${sanitizeRagCell(req.libraryName)} | Resource: ${sanitizeRagCell(req.resourceType)} | ${req.currentLimit} -> ${req.requestedLimit} | Status: ${sanitizeRagCell(req.status)}`,
      );
    }
    return {
      format: 'rag',
      module: 'superadmin-usage-quota-requests',
      document: lines.join('\n'),
      metadata: {
        total: list.total,
        pendingCount: list.summary.pendingCount,
        totalAddonMrrInr: list.summary.totalAddonMrrInr,
        generatedAt: list.generatedAt,
      },
    };
  }
}
