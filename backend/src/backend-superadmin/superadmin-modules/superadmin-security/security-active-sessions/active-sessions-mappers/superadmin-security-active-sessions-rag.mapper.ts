// RESPONSIBILITY: PII-safe Markdown projection for `?format=rag` queries in security-active-sessions (Rule 117).
// FLOW: SuperadminSecurityActiveSessionsQueryController -> mapActiveSessionsToRagMarkdown -> markdown response

import type {
  ActiveSessionRecord,
  ActiveSessionScopeCounts,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

function maskIp(ip: string): string {
  const trimmed = ip.trim();
  if (!trimmed) return 'unknown';
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':');
    return `${parts.slice(0, 2).join(':')}:*`;
  }
  return 'masked';
}

function safeLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>]/g, '\\$&');
}

/**
 * Renders active session records into flattened, PII-masked Markdown.
 */
export function mapActiveSessionsToRagMarkdown(
  items: readonly ActiveSessionRecord[],
  scopeCounts: ActiveSessionScopeCounts,
): string {
  const lines: string[] = [
    '# Active Security Sessions',
    `- Summary: Total=${scopeCounts.all} | Superadmin=${scopeCounts.superadmin} | LibraryAdmin=${scopeCounts.libraryAdmin}`,
    '',
  ];
  if (items.length === 0) {
    lines.push('No active sessions matched the current filter.');
    return lines.join('\n').trim();
  }
  for (const s of items) {
    const roleText = s.role ? safeLine(s.role) : 'UNSPECIFIED';
    const locText = s.location ? safeLine(s.location) : 'Unknown';
    lines.push(
      `## Session ${safeLine(s.sessionId.slice(0, 12))} — ${s.status}`,
      `- Role: ${roleText} | IP: ${maskIp(s.ipAddress)} | Location: ${locText}`,
      `- CreatedAt: ${safeLine(s.createdAt)}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
