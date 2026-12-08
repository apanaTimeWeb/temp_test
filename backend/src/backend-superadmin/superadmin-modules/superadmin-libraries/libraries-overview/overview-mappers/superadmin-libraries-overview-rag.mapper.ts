// RESPONSIBILITY: Maps LibraryOverviewDomainRecord collections to token-optimized RAG markdown (Rule 117).
// FLOW: QueryController (?format=rag) -> superadmin-libraries-overview-rag.mapper.ts -> sanitized Markdown string.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

/**
 * Renders library tenant directory rows into flattened Markdown for `?format=rag` queries.
 * Intent: Satisfy Rule 117 while omitting sensitive PII (`email`, `phone`, `gstNumber`) from RAG output.
 */
export function mapLibrariesOverviewToRagMarkdown(libraries: readonly LibraryOverviewDomainRecord[]): string {
  if (libraries.length === 0) {
    return '# Libraries Directory\n\nNo library tenants matched the current filter.';
  }
  const lines: string[] = ['# Superadmin Libraries Directory', ''];
  for (const lib of libraries) {
    lines.push(
      `## ${lib.name} (${lib.code}) — ${lib.status}`,
      `- City: ${lib.city} | Plan: ${lib.plan}`,
      `- Scale: Branches=${lib.branches}, Students=${lib.students}, AdminPanel=${String(lib.adminPanelEnabled)}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
