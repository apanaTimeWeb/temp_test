import type { MaintenanceLogItem } from '../../components/ManagerAssetsMaintenanceTable';

export const MANAGER_ASSETS_MAINTENANCE_SCENARIOS = {
  logs: [
    {
      id: 1,
      assetName: 'Main Hall AC Unit 1',
      issue: 'Compressor vibration and low cooling',
      reportedDate: '2026-04-01',
      scheduledDate: '2026-04-02',
      vendor: 'CoolAir Services',
      cost: 240000,
      status: 'pending',
      priority: 'urgent',
      type: 'breakdown',
    },
    {
      id: 2,
      assetName: 'UPS Inverter Bank A',
      issue: 'Quarterly battery electrolyte check',
      reportedDate: '2026-03-28',
      scheduledDate: '2026-04-05',
      vendor: 'PowerSafe Tech',
      cost: 85000,
      status: 'completed',
      priority: 'routine',
      type: 'preventive',
    },
  ] satisfies MaintenanceLogItem[],
  assets: [
    {
      name: 'Main Hall AC Unit 1',
      category: 'HVAC',
      location: 'Main Reading Hall',
      status: 'needs-repair',
    },
    {
      name: 'UPS Inverter Bank A',
      category: 'Electrical',
      location: 'Server Closet',
      status: 'operational',
    },
  ],
} as const;
