import { Module } from '@nestjs/common';
import { SuperadminSecurityIpFirewallController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-controllers/superadmin-security-ip-firewall.controller.js';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@Module({
  controllers: [SuperadminSecurityIpFirewallController],
  providers: [SuperadminSecurityIpFirewallService],
  exports: [SuperadminSecurityIpFirewallService],
})
export class SecurityIpFirewallModule {}
