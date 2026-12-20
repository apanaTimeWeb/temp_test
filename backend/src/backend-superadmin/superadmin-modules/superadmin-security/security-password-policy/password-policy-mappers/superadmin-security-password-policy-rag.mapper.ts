// RESPONSIBILITY: Sanitized RAG Markdown projection mapper for superadmin password policy.
// FLOW: SuperadminSecurityPasswordPolicyQueryController (?format=rag) -> mapPasswordPolicyToRagMarkdown

import type { SuperadminSecurityPasswordPolicyRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapPasswordPolicyToRagMarkdown(policy: SuperadminSecurityPasswordPolicyRecord): {
  format: 'rag';
  markdown: string;
  data: SuperadminSecurityPasswordPolicyRecord;
} {
  const lines = [
    '# Superadmin Password Policy',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Require Uppercase | ${policy.upper ? 'true' : 'false'} |`,
    `| Require Symbol | ${policy.symbol ? 'true' : 'false'} |`,
    `| Require Numbers | ${policy.requireNumbers ? 'true' : 'false'} |`,
    `| Require Lowercase | ${policy.requireLowercase ? 'true' : 'false'} |`,
    `| Min Length | ${sanitizeCell(policy.length)} |`,
    `| Expiry Days | ${sanitizeCell(policy.expiry)} |`,
    `| Prevent History Count | ${sanitizeCell(policy.preventHistoryCount)} |`,
    `| Hashing Algorithm | ${sanitizeCell(policy.hashingAlgorithm)} |`,
    `| Updated At | ${sanitizeCell(policy.updatedAt)} |`,
  ];

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: policy,
  };
}
