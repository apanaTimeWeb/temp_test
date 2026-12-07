import { Module } from '@nestjs/common';
import { SuperadminSecurityIpFirewallController } from './ip-firewall-controllers/superadmin-security-ip-firewall.controller.ts';
import { SuperadminSecurityIpFirewallService } from './ip-firewall-services/superadmin-security-ip-firewall.service.ts';

@Module({
  controllers: [SuperadminSecurityIpFirewallController],
  providers: [SuperadminSecurityIpFirewallService],
  exports: [SuperadminSecurityIpFirewallService],
})
export class SecurityIpFirewallModule {}
