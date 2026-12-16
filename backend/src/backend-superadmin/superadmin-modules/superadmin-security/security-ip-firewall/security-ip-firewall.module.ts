// RESPONSIBILITY: NestJS module wiring for security-ip-firewall: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityIpFirewallModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityIpFirewallQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-controllers/superadmin-security-ip-firewall-query.controller.js';
import { SuperadminSecurityIpFirewallCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-controllers/superadmin-security-ip-firewall-command.controller.js';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';
import { SuperadminSecurityIpFirewallReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSecurityIpFirewallQueryController, SuperadminSecurityIpFirewallCommandController],
  providers: [
    SuperadminSecurityIpFirewallReadRepository,
    {
      provide: SuperadminSecurityIpFirewallService,
      useFactory: (repo: SuperadminSecurityIpFirewallReadRepository) =>
        new SuperadminSecurityIpFirewallService(repo),
      inject: [SuperadminSecurityIpFirewallReadRepository],
    },
  ],
  exports: [SuperadminSecurityIpFirewallService],
})
export class SecurityIpFirewallModule {}
