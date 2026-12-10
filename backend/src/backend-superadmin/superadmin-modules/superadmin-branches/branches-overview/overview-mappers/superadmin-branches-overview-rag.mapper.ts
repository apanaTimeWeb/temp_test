// RESPONSIBILITY: Maps BranchOverviewDomainRecord collections to token-optimized RAG markdown (Rule 117).
// FLOW: SuperadminBranchesOverviewBranchDirectoryQueryService -> superadmin-branches-overview-rag.mapper.ts -> mapped output

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

/**
 * Renders branch records into flattened Markdown for `?format=rag` queries while masking manager PII.
 */
export function mapBranchesOverviewToRagMarkdown(branches: readonly BranchOverviewDomainRecord[]): string {
  if (branches.length === 0) {
    return '# Branches Directory\n\nNo branches matched the current filter.';
  }
  const lines: string[] = ['# Superadmin Branches Directory', ''];
  for (const b of branches) {
    lines.push(
      `## ${b.name} (${b.code}) — ${b.status}`,
      `- City: ${b.city} | Capacity: ${b.capacity} seats | Shifts: ${b.shiftsCount}`,
      `- Safety Check: OutstandingBooks=${b.outstandingBooks}, MemberDuesMinor=${b.memberDuesMinor}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
