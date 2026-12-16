// RESPONSIBILITY: Define compile-time types for security ip firewall; types alone do not validate runtime payloads.
// FLOW: Feature source -> superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Component and local state types owned by security_ip_firewall. */
export type SuperadminSecurityIpRule = {
  id: string | number;
  ip: string;
  type: 'BLOCKED' | 'ALLOWED';
  reason: string;
  date: string;
};

export type IpFirewallActionFilter = 'ALL' | 'ALLOW' | 'BLOCK';

export interface SuperadminSecurityOperationsPanelsProps {
  activeTab: string;
  newIp: string;
  setNewIp: (value: string) => void;
  newAction: 'ALLOW' | 'BLOCK';
  setNewAction: (value: 'ALLOW' | 'BLOCK') => void;
  newReason: string;
  setNewReason: (value: string) => void;
  actionFilter: IpFirewallActionFilter;
  setActionFilter: (value: IpFirewallActionFilter) => void;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  ipRules: readonly SuperadminSecurityIpRule[];
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPageZeroIndexed: number) => void;
  onPageSizeChange: (nextPageSize: number) => void;
  isCreating?: boolean;
  isExporting?: boolean;
  handleAddIp: () => void;
  handleDeleteIp: (id: string | number) => void;
  handleExportLogs: () => void;
  deletingIpId?: string | number | null;
}
