// RESPONSIBILITY: Shared domain record type for security-ip-firewall.
export interface IpFirewallRuleRecord {
  readonly id: string;
  readonly cidr: string;
  readonly action: 'ALLOW' | 'BLOCK';
  readonly reason: string;
  readonly createdAt: string;
}
