import { Module } from '@nestjs/common';
import { SuperadminSecurityIpFirewallQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-controllers/superadmin-security-ip-firewall-query.controller.js';
import { SuperadminSecurityIpFirewallCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-controllers/superadmin-security-ip-firewall-command.controller.js';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@Module({
  controllers: [SuperadminSecurityIpFirewallQueryController, SuperadminSecurityIpFirewallCommandController],
  providers: [SuperadminSecurityIpFirewallService],
  exports: [SuperadminSecurityIpFirewallService],
})
export class SecurityIpFirewallModule {}
