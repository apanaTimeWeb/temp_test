// RESPONSIBILITY: Sanitized RAG Markdown projection mapper for superadmin MFA policy.
// FLOW: SuperadminSecurityMfaQueryController (?format=rag) -> mapMfaPolicyToRagMarkdown

import type { SuperadminSecurityMfaPolicyRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapMfaPolicyToRagMarkdown(policy: SuperadminSecurityMfaPolicyRecord): {
  format: 'rag';
  markdown: string;
  data: SuperadminSecurityMfaPolicyRecord;
} {
  const methods = (policy.allowedMethods ?? []).map((m) => sanitizeCell(m)).join(', ');
  const lines = [
    '# Superadmin MFA Policy',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Enabled | ${policy.enabled ? 'true' : 'false'} |`,
    `| Enforced For Superadmin | ${policy.enforcedForSuperadmin ? 'true' : 'false'} |`,
    `| Enforced For Library Admin | ${policy.enforcedForLibraryAdmin ? 'true' : 'false'} |`,
    `| Step-Up Auth | ${policy.stepUpAuth ? 'true' : 'false'} |`,
    `| Allowed Methods | ${methods || 'none'} |`,
    `| Grace Logins | ${sanitizeCell(policy.graceLogins)} |`,
    `| Updated At | ${sanitizeCell(policy.updatedAt)} |`,
  ];

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: policy,
  };
}
