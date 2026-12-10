// RESPONSIBILITY: NestJS module wiring for superadmin-security.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminSecurityModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SecurityActiveSessionsModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/security-active-sessions.module.js';
import { SecurityAuditLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/security-audit-logs.module.js';
import { SecurityIpFirewallModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/security-ip-firewall.module.js';
import { SecurityLoginSecurityModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/security-login-security.module.js';
import { SecurityMfaModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/security-mfa.module.js';
import { SecurityOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/security-overview.module.js';
import { SecurityPasswordPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/security-password-policy.module.js';
import { SecurityThreatsModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/security-threats.module.js';

@Module({
  imports: [
    SecurityOverviewModule,
    SecurityLoginSecurityModule,
    SecurityPasswordPolicyModule,
    SecurityMfaModule,
    SecurityIpFirewallModule,
    SecurityActiveSessionsModule,
    SecurityThreatsModule,
    SecurityAuditLogsModule,
  ],
  exports: [
    SecurityOverviewModule,
    SecurityLoginSecurityModule,
    SecurityPasswordPolicyModule,
    SecurityMfaModule,
    SecurityIpFirewallModule,
    SecurityActiveSessionsModule,
    SecurityThreatsModule,
    SecurityAuditLogsModule,
  ],
})
export class SuperadminSecurityModule {}
