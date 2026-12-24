// RESPONSIBILITY: Normalize and export persisted IP firewall rules to formula-safe UTF-8 CSV.
import type { IpFirewallRuleRecordDto } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/schemas/SuperadminSecurityIpFirewallPolicySchema';
import type { SuperadminSecurityIpRule } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';

export function resolveIpRuleAction(rule: SuperadminSecurityIpRule): string {
  const rec = rule as unknown as { type?: unknown; action?: unknown };
  return String(rec.type ?? rec.action ?? '').toUpperCase();
}

export function normalizeIpFirewallRules(items: readonly IpFirewallRuleRecordDto[]): SuperadminSecurityIpRule[] {
  return items.map((rec) => {
    const rawAction = String(rec.type ?? rec.action ?? 'BLOCK').toUpperCase();
    return {
      id: rec.id,
      ip: String(rec.ip ?? rec.cidr ?? ''),
      type: rawAction === 'ALLOW' || rawAction === 'ALLOWED' ? 'ALLOWED' : 'BLOCKED',
      reason: String(rec.reason ?? ''),
      date: String(rec.date ?? rec.createdAt ?? ''),
    };
  });
}

export function exportIpFirewallRulesCsv(ipRules: readonly SuperadminSecurityIpRule[]): void {
  const headers = ['id', 'ip', 'type', 'reason', 'date'];
  const cell = (value: unknown) => {
    const s = String(value ?? '');
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(cell).join(','),
    ...ipRules.map((row) =>
      [row.id, row.ip, resolveIpRuleAction(row), row.reason, row.date].map(cell).join(','),
    ),
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `superadmin_ip_firewall_rules_${new Date().toISOString().split('T')[0]}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
