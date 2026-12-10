// RESPONSIBILITY: Shared domain record type for security-ip-firewall.
// FLOW: SuperadminSecurityIpFirewallReadRepository | SuperadminSecurityIpFirewallService -> superadmin-security-ip-firewall-record.types.ts

export interface IpFirewallRuleRecord {
  readonly id: string;
  readonly cidr: string;
  readonly action: 'ALLOW' | 'BLOCK';
  readonly reason: string;
  readonly createdAt: string;
}
