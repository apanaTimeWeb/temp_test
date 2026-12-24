// RESPONSIBILITY: Validated DTO schemas for IP firewall listing and rule creation (Rule 3, Rule 17, Rule 94).
// FLOW: SuperadminSecurityIpFirewallService -> superadmin-security-ip-firewall.dto.ts

import { isIP } from 'node:net';

import { z } from 'zod';

import { SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-constants.js';

export function isValidCidrOrIp(value: string): boolean {
  const [address, prefixRaw, ...extra] = value.split('/');
  if (extra.length > 0) return false;
  const ipVersion = isIP(address);
  if (ipVersion === 0) return false;
  if (prefixRaw === undefined) return true;
  if (!/^\d+$/.test(prefixRaw)) return false;
  const prefix = Number(prefixRaw);
  return ipVersion === 4 ? prefix >= 0 && prefix <= 32 : prefix >= 0 && prefix <= 128;
}

export const ListIpFirewallRulesQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.MAX_PAGE)
    .default(SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.MAX_LIMIT)
    .default(SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.DEFAULT_LIMIT),
  action: z.enum(['ALL', 'ALLOW', 'BLOCK']).default('ALL'),
  search: z
    .string()
    .trim()
    .max(SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.MAX_SEARCH_LENGTH)
    .optional(),
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export const SuperadminSecurityIpRuleSchema = z
  .object({
    cidr: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .refine(isValidCidrOrIp, { message: 'cidr must be a valid IPv4/IPv6 address or CIDR block.' }),
    action: z.enum(['ALLOW', 'BLOCK']),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

export type ListIpFirewallRulesQueryDto = z.infer<typeof ListIpFirewallRulesQuerySchema>;
export type CreateIpFirewallRuleDto = z.infer<typeof SuperadminSecurityIpRuleSchema>;
