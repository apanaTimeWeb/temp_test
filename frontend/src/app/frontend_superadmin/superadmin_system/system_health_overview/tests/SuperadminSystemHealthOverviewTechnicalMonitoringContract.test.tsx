/**
 * Responsibility: Verify contracts for all 15 SuperAdmin Technical Monitoring dimensions:
 * 1. Application/server status
 * 2. Database connectivity
 * 3. API response times
 * 4. Error rate
 * 5. Background jobs/queues
 * 6. Email/SMS delivery failures
 * 7. Payment webhook status
 * 8. Storage availability
 * 9. Backup jobs
 * 10. Database capacity
 * 11. Security alerts
 * 12. Scheduled maintenance
 * 13. Application version
 * 14. Deployment history
 * 15. Feature release controls
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SuperadminSystemHealthOverviewMain from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewMain';
import messages from '@/app/frontend_superadmin/superadmin_system/system_health_overview/locales/superadmin_system_health_overview_en.json';
import { SUPERADMIN_16_MODULES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/constants/SuperadminNavigationShellItems';

const LIVE_HEALTH_RESPONSE = {
  success: true,
  data: {
    services: [
      { id: 'srv-1', name: 'PostgreSQL Primary Cluster', category: 'Database', node: 'db-master-01', latency: '3.2ms', cpu: 42, memory: '12.4 GB / 32 GB', status: 'Healthy', uptime: '99.99%' },
      { id: 'srv-2', name: 'Redis Sentinel Cache', category: 'Cache', node: 'redis-node-01', latency: '0.8ms', cpu: 18, memory: '4.1 GB / 8 GB', status: 'Healthy', uptime: '100%' },
    ],
    infraNodes: [{ id: 'cpu', name: 'API Cluster CPU', spec: '8 vCPU', usage: 34, ping: '12ms', status: 'Healthy' }],
    dbNodes: [{ id: 'pg', name: 'PostgreSQL Primary', spec: '32 GB', usage: 44, ping: '3ms', status: 'Healthy' }],
    integrations: [],
    cronJobs: [],
    telemetry: { uptimeLabel: '2d 4h', nodeVersion: 'v22.0.0', hostname: 'api-01', dbLatencyMs: 3, dbConnections: 12, cpuPercent: 28, memoryPercent: 45, memoryUsedGb: 7.2, memoryTotalGb: 16 },
  },
};

function renderWithMessages(ui: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>{ui}</NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('SuperAdmin Technical Monitoring 15 Dimensions Contract', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => LIVE_HEALTH_RESPONSE,
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('1. Verifies Sidebar Module 15 Navigation SubItems map to technical monitoring tabs', () => {
    const systemModule = SUPERADMIN_16_MODULES.find((m) => m.id === 'system');
    expect(systemModule).toBeDefined();
    expect(systemModule?.subItems).toHaveLength(5);
    const subItemIds = systemModule?.subItems.map((s) => s.id);
    expect(subItemIds).toEqual([
      'sys_server',
      'sys_db',
      'sys_api_queue',
      'sys_security_maintenance',
      'sys_releases',
    ]);
  });

  it('2. Verifies Application/Server status, Latency & Error Rate telemetry rendered', async () => {
    renderWithMessages(<SuperadminSystemHealthOverviewMain />);
    expect(screen.getByText(/Core Microservices & Server Telemetry/i)).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByText(/PostgreSQL Primary Cluster/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Redis Sentinel Cache/i)).toBeTruthy();
    });
  });

  it('3. Verifies Database Connectivity, Storage Availability & Backup verification', () => {
    renderWithMessages(<SuperadminSystemHealthOverviewMain />);
    expect(screen.getByText(/Scheduled Maintenance & Storage Capacity/i)).toBeTruthy();
    expect(screen.getByText(/PostgreSQL Disk/i)).toBeTruthy();
    expect(screen.getByText(/Object Storage \(S3\)/i)).toBeTruthy();
    expect(screen.getByText(/Completed Backup Jobs/i)).toBeTruthy();
  });

  it('4. Verifies Security Alerts, Outbox Queue & honest external provider status', () => {
    renderWithMessages(<SuperadminSystemHealthOverviewMain />);
    expect(screen.getByText(/Security Defense & Edge Telemetry/i)).toBeTruthy();
    expect(screen.getByText(/WAF \/ Edge Probes/i)).toBeTruthy();
    expect(screen.getByText(/SSL \/ TLS Certificate/i)).toBeTruthy();
    expect(screen.getByText(/Payment Webhook Ingress/i)).toBeTruthy();
    expect(screen.getByText(/Outbox Dead-Letter/i)).toBeTruthy();
  });

  it('5. Verifies Application Version, Deployment History & Feature Release Controls (honest maintenanceGate label)', () => {
    renderWithMessages(<SuperadminSystemHealthOverviewMain />);
    expect(screen.getByText(/Application Version, Deployments & Feature Controls/i)).toBeTruthy();
    expect(screen.getByText(/Policy Flags Only \(Not Auto-Enforced\)/i)).toBeTruthy();
    expect(screen.getByText(/Recent Production Deployments/i)).toBeTruthy();
    expect(screen.getByText(/Feature Release Controls & Killswitches/i)).toBeTruthy();
    expect(screen.getAllByText(/OPEN \(STANDBY\)/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/503 LOCKOUT ACTIVE/i)).toBeNull();

    // Toggle a feature release switch
    const switchBtns = screen.getAllByRole('switch');
    expect(switchBtns.length).toBeGreaterThanOrEqual(6);
    fireEvent.click(switchBtns[0]);
  });

  it('6. Verifies Technical Health Category Pill Navigation toggles view filters', () => {
    renderWithMessages(<SuperadminSystemHealthOverviewMain />);
    const releasesTab = screen.getByTestId('system-health-tab-releases');
    expect(releasesTab).toBeTruthy();
    fireEvent.click(releasesTab);
    expect(screen.getByText(/Feature Release Controls & Killswitches/i)).toBeTruthy();

    const allTab = screen.getByTestId('system-health-tab-all');
    fireEvent.click(allTab);
    expect(screen.getByText(/Core Microservices & Server Telemetry/i)).toBeTruthy();
  });
});
