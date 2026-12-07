import { Module } from '@nestjs/common';
import { SecurityActiveSessionsModule } from './security-active-sessions/security-active-sessions.module.ts';
import { SecurityAuditLogsModule } from './security-audit-logs/security-audit-logs.module.ts';
import { SecurityIpFirewallModule } from './security-ip-firewall/security-ip-firewall.module.ts';
import { SecurityLoginSecurityModule } from './security-login-security/security-login-security.module.ts';
import { SecurityMfaModule } from './security-mfa/security-mfa.module.ts';
import { SecurityOverviewModule } from './security-overview/security-overview.module.ts';
import { SecurityPasswordPolicyModule } from './security-password-policy/security-password-policy.module.ts';
import { SecurityThreatsModule } from './security-threats/security-threats.module.ts';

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
