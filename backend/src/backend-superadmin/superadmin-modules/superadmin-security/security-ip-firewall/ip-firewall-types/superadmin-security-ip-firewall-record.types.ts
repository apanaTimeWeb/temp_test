// RESPONSIBILITY: Shared domain record type for security-ip-firewall.
// FLOW: SuperadminSecurityIpFirewallReadRepository | SuperadminSecurityIpFirewallService -> superadmin-security-ip-firewall-record.types.ts

export interface IpFirewallRuleRecord {
  readonly id: string;
  readonly cidr: string;
  readonly action: 'ALLOW' | 'BLOCK';
  readonly reason: string;
  readonly createdAt: string;
}

export type IpFirewallActionFilter = 'ALL' | 'ALLOW' | 'BLOCK';

export interface IpFirewallPageQuery {
  readonly page: number;
  readonly limit: number;
  readonly action: IpFirewallActionFilter;
  readonly search?: string;
}

export interface IpFirewallPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface IpFirewallCounts {
  readonly total: number;
  readonly blocked: number;
  readonly allowed: number;
}

export interface IpFirewallAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}
