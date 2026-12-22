// RESPONSIBILITY: Sanitized Markdown projection for `?format=rag` queries in security-ip-firewall (Rule 117).
// FLOW: SuperadminSecurityIpFirewallQueryController -> mapIpFirewallRulesToRagMarkdown -> markdown response

import type {
  IpFirewallCounts,
  IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

function safeLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>]/g, '\\$&');
}

/**
 * Renders IP firewall rules into flattened, sanitized Markdown.
 */
export function mapIpFirewallRulesToRagMarkdown(
  items: readonly IpFirewallRuleRecord[],
  counts: IpFirewallCounts,
): string {
  const lines: string[] = [
    '# IP Firewall Rules',
    `- Summary: Total=${counts.total} | Blocked=${counts.blocked} | Allowed=${counts.allowed}`,
    '',
  ];
  if (items.length === 0) {
    lines.push('No IP firewall rules matched the current filter.');
    return lines.join('\n').trim();
  }
  for (const r of items) {
    lines.push(
      `## [${r.action}] ${safeLine(r.cidr)}`,
      `- Reason: ${safeLine(r.reason)} | CreatedAt: ${safeLine(r.createdAt)}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
