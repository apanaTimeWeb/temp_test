// RESPONSIBILITY: Canonical 3-segment domain event names for security-ip-firewall (Rule 50).
// FLOW: repositories/services -> superadmin-security-ip-firewall-events.constants.ts

export const SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS = Object.freeze({
  RULE_CREATED: 'SECURITY.IP_FIREWALL.CREATED',
  RULE_DELETED: 'SECURITY.IP_FIREWALL.DELETED',
} as const);

export type SuperadminSecurityIpFirewallEventName =
  (typeof SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS)[keyof typeof SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS];
