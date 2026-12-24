'use client';
import { useState, useEffect } from 'react';
import { Sliders, Server, Database, Globe, Shield, Rocket } from 'lucide-react';
import SuperadminSystemHealthOverviewNetworkMetrics from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewNetworkMetrics';
import SuperadminSystemHealthOverviewInfrastructure from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewInfrastructure';
import SuperadminSystemHealthOverviewIntegrations from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewIntegrations';
import SuperadminSystemHealthOverviewServicesTable, { type ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import { SuperadminSystemHealthOverviewSecurityMaintenanceCard } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewSecurityMaintenanceCard';
import { SuperadminSystemHealthOverviewReleasesControlsCard } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewReleasesControlsCard';
import type { DeploymentRecord, SystemRuntimeControls } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthKillswitchesConfig';
import type { SystemHealthActionType } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

interface DashboardSectionsProps {
  refreshTrigger?: number;
  remoteHealth?: Record<string, unknown> | null;
  onRefresh?: () => void;
  onExecuteAction?: (payload: {
    actionType: SystemHealthActionType;
    targetId: string;
    enabled?: boolean;
  }) => Promise<unknown>;
}

const HEALTH_CATEGORIES = [
  { id: 'all', label: 'All Technical Monitors', icon: Sliders },
  { id: 'server', label: 'Server & Application Nodes', icon: Server },
  { id: 'database', label: 'Database & Storage', icon: Database },
  { id: 'queues', label: 'API, Queues & Webhooks', icon: Globe },
  { id: 'security', label: 'Security & Maintenance', icon: Shield },
  { id: 'releases', label: 'Releases & Killswitches', icon: Rocket },
] as const;

type HealthCategoryId = typeof HEALTH_CATEGORIES[number]['id'];

export default function SuperadminSystemHealthOverviewDashboardSections({
  refreshTrigger = 0,
  remoteHealth = null,
  onRefresh,
  onExecuteAction,
}: DashboardSectionsProps) {
  const remoteServices = Array.isArray(remoteHealth?.services) ? (remoteHealth.services as ServiceNode[]) : undefined;
  const remoteInfraNodes = Array.isArray(remoteHealth?.infraNodes)
    ? (remoteHealth.infraNodes as Array<{ id: string; name: string; spec: string; usage: number; ping: string; status: string }>)
    : undefined;
  const remoteDbNodes = Array.isArray(remoteHealth?.dbNodes)
    ? (remoteHealth.dbNodes as Array<{ id: string; name: string; spec: string; usage: number; ping: string; status: string }>)
    : undefined;
  const remoteTelemetry = remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
    ? (remoteHealth.telemetry as Record<string, unknown>)
    : undefined;
  const [activeCategory, setActiveCategory] = useState<HealthCategoryId>('all');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') as HealthCategoryId | null;
      if (tab && HEALTH_CATEGORIES.some((c) => c.id === tab)) {
        setActiveCategory(tab);
      }
    }
  }, []);

  const isVisible = (cat: HealthCategoryId) => {
    return activeCategory === 'all' || activeCategory === cat;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Category Navigation Bar */}
      <nav
        role="tablist"
        aria-label="Technical Health Monitors"
        className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-border hide-scrollbar"
      >
        {HEALTH_CATEGORIES.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeCategory === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveCategory(tab.id);
                if (typeof window !== 'undefined') {
                  const url = new URL(window.location.href);
                  if (tab.id === 'all') {
                    url.searchParams.delete('tab');
                  } else {
                    url.searchParams.set('tab', tab.id);
                  }
                  window.history.replaceState({}, '', url.toString());
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer ${
                isSelected
                  ? 'bg-success-bg text-success-text border border-success-border shadow-xs'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
              data-testid={`system-health-tab-${tab.id}`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 1. Network Metrics KPI Banner (API Response Times, Error Rate, Requests, Sockets) */}
      {(isVisible('server') || isVisible('queues')) && (
        <SuperadminSystemHealthOverviewNetworkMetrics remoteHealth={remoteHealth} />
      )}

      {/* 2. Core Microservices Table (Application/Server Status, Latency, CPU, Memory) */}
      {(isVisible('server') || isVisible('database')) && (
        <SuperadminSystemHealthOverviewServicesTable
          remoteServices={remoteServices}
          cpuCount={typeof remoteTelemetry?.cpuCount === 'number' ? remoteTelemetry.cpuCount : null}
          onRefresh={onRefresh}
          onExecuteAction={onExecuteAction}
        />
      )}

      {/* 3. Compute & Database Capacity Infrastructure */}
      {(isVisible('server') || isVisible('database')) && (
        <SuperadminSystemHealthOverviewInfrastructure
          remoteInfraNodes={remoteInfraNodes}
          remoteDbNodes={remoteDbNodes}
          remoteTelemetry={remoteTelemetry}
          onExecuteAction={onExecuteAction}
        />
      )}

      {/* 4. API Integrations, Webhooks, Background Queues & Cron Jobs */}
      {(isVisible('queues') || isVisible('database')) && (
        <SuperadminSystemHealthOverviewIntegrations
          remoteIntegrations={Array.isArray(remoteHealth?.integrations) ? remoteHealth.integrations : undefined}
          remoteCronJobs={Array.isArray(remoteHealth?.cronJobs) ? remoteHealth.cronJobs : undefined}
          onExecuteAction={onExecuteAction}
        />
      )}

      {/* 5. Security Alerts, Scheduled Maintenance, Storage & Webhook Ingress */}
      {(isVisible('security') || isVisible('database')) && (
        <SuperadminSystemHealthOverviewSecurityMaintenanceCard remoteHealth={remoteHealth} />
      )}

      {/* 6. Releases, Deployment History & Feature Controls */}
      {(isVisible('releases') || isVisible('server')) && (
        <SuperadminSystemHealthOverviewReleasesControlsCard
          remoteTelemetry={remoteTelemetry}
          remoteRuntimeControls={
            remoteHealth?.runtimeControls && typeof remoteHealth.runtimeControls === 'object'
              ? (remoteHealth.runtimeControls as Partial<SystemRuntimeControls>)
              : undefined
          }
          remoteDeployments={
            Array.isArray(remoteHealth?.deployments)
              ? (remoteHealth.deployments as DeploymentRecord[])
              : undefined
          }
          onExecuteAction={onExecuteAction}
        />
      )}
    </div>
  );
}
